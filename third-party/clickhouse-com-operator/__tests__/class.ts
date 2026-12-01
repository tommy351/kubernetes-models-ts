import { describe, it, expect } from "vitest";
import { ClickHouseCluster } from "../gen/clickhouse.com/v1alpha1/ClickHouseCluster.js";
import { KeeperCluster } from "../gen/clickhouse.com/v1alpha1/KeeperCluster.js";

describe("KeeperCluster", () => {
  const keeper = new KeeperCluster({
    metadata: {
      name: "sample",
    },
    spec: {
      replicas: 3,
      dataVolumeClaimSpec: {
        resources: {
          requests: {
            storage: "1Gi",
          },
        },
      },
    },
  });

  it("should set apiVersion", () => {
    expect(keeper).toHaveProperty("apiVersion", "clickhouse.com/v1alpha1");
  });

  it("should set kind", () => {
    expect(keeper).toHaveProperty("kind", "KeeperCluster");
  });

  it("validate", () => {
    expect(() => keeper.validate()).not.toThrow();
  });

  it("toJSON", () => {
    expect(keeper.toJSON()).toEqual({
      apiVersion: "clickhouse.com/v1alpha1",
      kind: "KeeperCluster",
      metadata: {
        name: "sample",
      },
      spec: {
        replicas: 3,
        dataVolumeClaimSpec: {
          resources: {
            requests: {
              storage: "1Gi",
            },
          },
        },
      },
    });
  });
});

describe("ClickHouseCluster", () => {
  const cluster = new ClickHouseCluster({
    metadata: {
      name: "sample",
    },
    spec: {
      replicas: 2,
      dataVolumeClaimSpec: {
        resources: {
          requests: {
            storage: "1Gi",
          },
        },
      },
      keeperClusterRef: {
        name: "sample",
      },
    },
  });

  it("should set apiVersion", () => {
    expect(cluster).toHaveProperty("apiVersion", "clickhouse.com/v1alpha1");
  });

  it("should set kind", () => {
    expect(cluster).toHaveProperty("kind", "ClickHouseCluster");
  });

  it("validate", () => {
    expect(() => cluster.validate()).not.toThrow();
  });

  it("toJSON", () => {
    expect(cluster.toJSON()).toEqual({
      apiVersion: "clickhouse.com/v1alpha1",
      kind: "ClickHouseCluster",
      metadata: {
        name: "sample",
      },
      spec: {
        replicas: 2,
        dataVolumeClaimSpec: {
          resources: {
            requests: {
              storage: "1Gi",
            },
          },
        },
        keeperClusterRef: {
          name: "sample",
        },
      },
    });
  });

  it("should require keeperClusterRef", () => {
    const invalid = new ClickHouseCluster({
      metadata: {
        name: "sample",
      },
      // @ts-expect-error
      spec: {
        replicas: 2,
      },
    });

    expect(() => invalid.validate()).toThrow(
      "data/spec must have required property keeperClusterRef",
    );
  });
});
