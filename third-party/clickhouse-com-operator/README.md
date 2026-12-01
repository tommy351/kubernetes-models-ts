# @kubernetes-models/clickhouse-com-operator

[ClickHouse Operator](https://github.com/ClickHouse/clickhouse-operator) models — typed `ClickHouseCluster` and `KeeperCluster` custom resources of the official Kubernetes operator for ClickHouse (API group `clickhouse.com`).

For the Altinity operator (API group `clickhouse.altinity.com`), use [@kubernetes-models/clickhouse](https://www.npmjs.com/package/@kubernetes-models/clickhouse) instead.

## Installation

Install with npm.

```sh
npm install @kubernetes-models/clickhouse-com-operator
```

## Usage

```js
import { ClickHouseCluster } from "@kubernetes-models/clickhouse-com-operator/clickhouse.com/v1alpha1/ClickHouseCluster";
import { KeeperCluster } from "@kubernetes-models/clickhouse-com-operator/clickhouse.com/v1alpha1/KeeperCluster";

// Create a new Keeper cluster
const keeper = new KeeperCluster({
  metadata: {
    name: "sample"
  },
  spec: {
    replicas: 3,
    dataVolumeClaimSpec: {
      resources: {
        requests: {
          storage: "1Gi"
        }
      }
    }
  }
});

// Create a new ClickHouse cluster that uses the Keeper cluster for coordination
const cluster = new ClickHouseCluster({
  metadata: {
    name: "sample"
  },
  spec: {
    replicas: 2,
    dataVolumeClaimSpec: {
      resources: {
        requests: {
          storage: "1Gi"
        }
      }
    },
    keeperClusterRef: {
      name: "sample"
    }
  }
});

// Validate against JSON schema
keeper.validate();
cluster.validate();
```

## License

MIT
