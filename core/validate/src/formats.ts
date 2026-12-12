import { Ajv, Format } from "ajv";
import { fullFormats } from "ajv-formats/dist/formats.js";
import draft2019Formats from "ajv-formats-draft2019/formats/index.js";
import isCidr from "is-cidr";

// From: https://github.com/miguelmota/is-base64/blob/0702e189090921a2f11b4342f27906ff8c43d7ec/is-base64.js#L15
const rBase64 =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

// https://github.com/kubernetes/apimachinery/blob/8c18d83/pkg/api/resource/quantity.go
const rSignedNumber = /[+-]?(?:\d+|\d+\.\d+|\d+\.|\.\d+)/;
// https://github.com/kubernetes/apimachinery/blob/v0.37.2/pkg/api/resource/suffix.go
const rBinarySI = /[KMGTPE]i/;
// Kubernetes only supports a subset of SI prefixes.
const rDecimalSI = /[numkMGTPE]/;
// Exponent must be an integer (parsed with strconv.ParseInt).
const rDecimalExponent = /[eE][+-]?\d+/;
const rQuantitySuffix = new RegExp(
  `(?:${rBinarySI.source}|${rDecimalSI.source}|${rDecimalExponent.source})?`,
);
const rQuantity = new RegExp(
  `^${rSignedNumber.source}${rQuantitySuffix.source}$`,
);

export const formats: Record<string, Format> = {
  ...fullFormats,
  ...draft2019Formats,
  byte: {
    type: "string",
    validate: (value: string) => rBase64.test(value),
  },
  quantity: {
    type: "string",
    validate: rQuantity,
  },
  // This format is used in Istio.
  string: {
    type: "string",
    validate: (value: unknown) => typeof value === "string",
  },
  cidr: {
    type: "string",
    validate: (value: string) => isCidr(value) !== 0,
  },
};

export function addFormats(ajv: Ajv): void {
  for (const [name, format] of Object.entries(formats)) {
    ajv.addFormat(name, format);
  }
}
