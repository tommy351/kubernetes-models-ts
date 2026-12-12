import { parseAllDocuments, DocumentOptions } from "yaml";
import { mapValues } from "es-toolkit";
import {
  composeGenerators,
  type Definition,
  type GroupVersionKind,
  writeOutputFiles,
  type Schema,
  getAPIVersion,
} from "@kubernetes-models/generate";
import generateDefinitions from "./generators/definition.js";
import generateAliases from "./generators/alias.js";
import generateSchemas from "./generators/schema.js";

interface CustomResourceDefinition {
  spec: CustomResourceDefinitionSpec;
}

interface CustomResourceDefinitionSpec {
  group: string;
  names: CustomResourceDefinitionNames;
  validation?: CustomResourceDefinitionValidation;
  version?: string;
  versions?: CustomResourceDefinitionVersion[];
}

interface CustomResourceDefinitionNames {
  categories?: string[];
  kind: string;
  listKind?: string;
  plural: string;
  shortNames?: string[];
  singular?: string;
}

interface CustomResourceDefinitionVersion {
  name: string;
  schema?: CustomResourceDefinitionValidation;
}

interface CustomResourceDefinitionValidation {
  openAPIV3Schema: Schema;
}

function fixMissingSchemaType(schema: Schema): void {
  if (!schema.type) {
    if (schema.properties) {
      schema.type = "object";
    } else if (schema.items) {
      schema.type = "array";
    } else if (schema.additionalProperties) {
      schema.type = "object";
    }
  }

  // Ajv rejects `nullable` without `type`. This happens on untyped schemas
  // such as `x-kubernetes-int-or-string` fields (`anyOf: [integer, string]`),
  // so express nullability as an extra alternative instead.
  if (schema.nullable && !schema.type) {
    delete schema.nullable;

    if (schema.anyOf) {
      schema.anyOf = [...schema.anyOf, { type: "null" }];
    } else if (schema.oneOf) {
      schema.oneOf = [...schema.oneOf, { type: "null" }];
    } else if (schema.allOf) {
      schema.anyOf = [{ allOf: schema.allOf }, { type: "null" }];
      delete schema.allOf;
    }
  }
}

function formatSchema(schema: Schema): Schema {
  fixMissingSchemaType(schema);

  switch (schema.type) {
    case "object": {
      const { properties = {}, additionalProperties } = schema;

      return {
        ...schema,
        properties: mapValues(properties, (prop) => formatSchema(prop)),
        ...(additionalProperties && {
          additionalProperties: formatSchema(additionalProperties),
        }),
      };
    }

    case "array":
      return {
        ...schema,
        ...(schema.items && { items: formatSchema(schema.items) }),
      };
  }

  return schema;
}

function generateDefinition(
  gvk: GroupVersionKind,
  validation: CustomResourceDefinitionValidation,
): Definition {
  const {
    properties = {},
    required = [],
    ...schema
  } = formatSchema(validation.openAPIV3Schema);

  schema.properties = {
    ...properties,
    apiVersion: {
      ...properties.apiVersion,
      type: "string",
      enum: [getAPIVersion(gvk)],
    },
    kind: {
      ...properties.kind,
      type: "string",
      enum: [gvk.kind],
    },
    metadata: {
      $ref: "io.k8s.apimachinery.pkg.apis.meta.v1.ObjectMeta#",
    },
  };

  schema.required = [...new Set([...required, "apiVersion", "kind"])];

  return {
    gvk: [gvk],
    schemaId: `${gvk.group}.${gvk.version}.${gvk.kind}`,
    schema,
  };
}

function gvkToString(gvk: GroupVersionKind): string {
  return [gvk.group, gvk.version, gvk.kind].join("/");
}

function dedupeDefinitions(definitions: readonly Definition[]): Definition[] {
  const map: Record<string, Definition> = {};

  for (const def of definitions) {
    if (!def.gvk) continue;

    for (const gvk of def.gvk) {
      // We don't need to check if the definition exists in the map or not.
      // Values which come first should always be overridden.
      map[gvkToString(gvk)] = def;
    }
  }

  return Object.values(map);
}

const generator = composeGenerators([
  generateDefinitions,
  generateSchemas,
  generateAliases,
]);

export interface GenerateOptions {
  input: string;
  outputPath: string;
  yamlVersion?: DocumentOptions["version"];
}

export async function generate(options: GenerateOptions): Promise<void> {
  const data: CustomResourceDefinition[] = parseAllDocuments(options.input, {
    version: options.yamlVersion ?? "1.2",
  })
    .map((doc) => doc.toJSON())
    .filter((x) => x != null && typeof x === "object")
    .filter(({ apiVersion }: { apiVersion: string }) =>
      ["apiextensions.k8s.io/v1beta1", "apiextensions.k8s.io/v1"].includes(
        apiVersion,
      ),
    )
    .filter(({ kind }) => kind === "CustomResourceDefinition");
  const definitions: Definition[] = [];

  for (const crd of data) {
    const group = crd.spec.group;
    const kind = crd.spec.names.kind;

    if (Array.isArray(crd.spec.versions) && crd.spec.versions.length) {
      for (const version of crd.spec.versions) {
        const validation = version.schema || crd.spec.validation;
        const gvk = {
          group,
          version: version.name,
          kind,
        };

        if (validation) {
          definitions.push(generateDefinition(gvk, validation));
        }
      }
    } else if (crd.spec.version) {
      const validation = crd.spec.validation;
      const gvk = {
        group,
        kind,
        version: crd.spec.version,
      };

      if (validation) {
        definitions.push(generateDefinition(gvk, validation));
      }
    }
  }

  const files = await generator(dedupeDefinitions(definitions));

  await writeOutputFiles(options.outputPath, files);
}
