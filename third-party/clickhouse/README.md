# @kubernetes-models/clickhouse

ClickHouse models.

This package contains the following operators:

- [ClickHouse Operator](https://github.com/ClickHouse/clickhouse-operator), the official operator
- [Altinity Kubernetes Operator for ClickHouse](https://github.com/Altinity/clickhouse-operator)

Feel free to submit an issue or a pull request if the operator you are using is not here.

## Installation

Install with npm.

```sh
npm install @kubernetes-models/clickhouse
```

## Usage

### ClickHouse Operator

```js
import { ClickHouseCluster } from "@kubernetes-models/clickhouse/clickhouse.com/v1alpha1/ClickHouseCluster";
import { KeeperCluster } from "@kubernetes-models/clickhouse/clickhouse.com/v1alpha1/KeeperCluster";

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

### Altinity

```js
import { ClickHouseInstallation } from "@kubernetes-models/clickhouse/clickhouse.altinity.com/v1/ClickHouseInstallation";

// Create a new installation
const installation = new ClickHouseInstallation({
  metadata: {
    name: "simple-01"
  },
  spec: {
    configuration: {
      clusters: [{ name: "simple" }],
      users: {
        "test_user/password_sha256_hex":
          "10a6e6cc8311a3e2bcc09bf6c199adecd5dd59408c343e926b129c4914f3cb01",
        "test_user/networks/ip": ["0.0.0.0/0"]
      }
    }
  }
});

// Validate against JSON schema
installation.validate();
```

## License

MIT
