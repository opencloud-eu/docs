---
sidebar_position: 2
id: link-brute-force-protection
title: Public Links - Brute Force Protection
description: Limit the number of wrong passwords that can be tried for a password protected public link
draft: false
---

# Public Links: Brute Force Protection

Public links can be opened without an account, so anyone who knows a link can try passwords for it. OpenCloud limits these attempts: it counts the wrong passwords that are sent for a link, and blocks the link when there were too many.

The protection is enabled by default.

## How it works

- By default, **5 wrong passwords** are allowed for a link **within one hour**.
- With the next wrong password, the link is blocked. Requests for a blocked link are answered with the HTTP status `429 Too Many Requests`.
- A blocked link is blocked **for everyone**, also for people who enter the correct password.
- The link opens again as soon as no more than the allowed number of wrong passwords were sent within the last hour. Depending on when the wrong passwords were sent, this takes between a moment and the whole hour.
- Entering the correct password doesn't reset the counter.

Only wrong passwords are counted. Opening a link without entering a password, or opening a link that doesn't exist, doesn't count.

:::note
Because a blocked link is blocked for everyone, someone who knows a link can lock out its users for a while by sending wrong passwords. Keep this in mind when you choose the limit.
:::

## Change the limit

With `opencloud-compose`, add the variables to the `opencloud` service's environment. Compose uses `.env` for variable substitution, so adding the values there alone won't pass them to the container.

Create `custom/public-link-protection.yml` in your `opencloud-compose` directory:

```yaml
services:
  opencloud:
    environment:
      STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS: "${STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS:-5}"
      STORAGE_PUBLICLINK_BRUTE_FORCE_TIME_GAP: "${STORAGE_PUBLICLINK_BRUTE_FORCE_TIME_GAP:-1h}"
```

In `.env`, append `:custom/public-link-protection.yml` to the existing `COMPOSE_FILE` value. Keep the Compose files already listed there.

Set the limit and time window in `.env` as needed. The overlay uses these defaults if you omit the variables:

```env
STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS=5
STORAGE_PUBLICLINK_BRUTE_FORCE_TIME_GAP=1h
```

- `STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS` is the number of wrong passwords that are allowed within the time gap.
- `STORAGE_PUBLICLINK_BRUTE_FORCE_TIME_GAP` is the time in which the wrong passwords are counted, for example `30m`, `1h` or `24h`.

For example, to allow 10 wrong passwords within 2 hours:

```env
STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS=10
STORAGE_PUBLICLINK_BRUTE_FORCE_TIME_GAP=2h
```

Run `docker compose up -d opencloud` to apply the changes. For other deployment methods, set these variables in the environment of the process that runs the `storage-publiclink` service.

## Disable the protection

Set one of the two values to `0` and apply the change as described above:

```env
STORAGE_PUBLICLINK_BRUTE_FORCE_MAX_ATTEMPTS=0
```

## Where the attempts are stored

The wrong attempts are kept in a store. By default, this is the `nats-js-kv` store that other OpenCloud services use as well, so a standard installation needs no further configuration.

If you run the services of OpenCloud separately, or more than one instance of the `storage-publiclink` service, note:

- The `storage-publiclink` service must be able to reach the store. While the protection is enabled and the store can't be reached, public links can't be opened.
- All instances of the service must use the same store, so that they count together.
- With more than one instance, the limit is not exact: wrong attempts that different instances count at the same moment can overwrite each other in the store. In the worst case, the number of wrong passwords that can be tried is the limit times the number of instances. With 3 instances and the default limit, that is 15 wrong passwords within one hour. Choose a lower limit if this matters for your installation.

The store follows the shared `OC_PERSISTENT_STORE` settings, and can be configured for this service alone with the `STORAGE_PUBLICLINK_STORE` settings, for example:

```env
STORAGE_PUBLICLINK_STORE=nats-js-kv
STORAGE_PUBLICLINK_STORE_NODES=nats:9233
```

With Compose, pass any store settings you use to the service through its `environment` section as well.

All settings are listed in the [environment variables of the storage-publiclink service](../../../dev/server/services/storage-publiclink/env-vars.mdx).
