---
sidebar_position: 5
id: web-client-reload
title: Updating Web Clients
description: How OpenCloud tells web clients about configuration changes, how to configure it and how to size it for large deployments.
draft: false
---

# Updating web clients

The web client loads its configuration (`config.json`) and its theme once, when the page loads. Without help from the server, a change only reaches a user when they reload the page, which can take hours or days for a tab that stays open.

OpenCloud tells web clients about changes, so that they pick them up while they are open:

- A new or removed **announcement banner** appears or disappears at once.
- A changed **option** of the web client, for example `WEB_OPTION_DISABLE_FEEDBACK_LINK`, is applied without a reload.
- A **new or reset logo** is shown without a reload.
- After **disabling or adding a web app**, changing the theme, the OIDC settings, custom scripts or styles, users are asked to reload the page. These settings only take effect when the page loads.
- After an **upgrade**, users are asked to reload the page. Otherwise an open tab keeps running the old web client, which fails as soon as it tries to load a part of the code that no longer exists on the server.
- Administrators can **ask all users to reload**, or force a reload, with a command.

## How it works

The web client keeps a Server-Sent Events (SSE) connection to OpenCloud, which it already uses for notifications. The web service sends a `client-reload` event to all open connections when something changes. Each event names what the client has to do:

| Trigger                                                                                          | Mode                        | What the web client does                                                                           |
| ------------------------------------------------------------------------------------------------ | --------------------------- | -------------------------------------------------------------------------------------------------- |
| The announcement banner is saved in the admin settings                                           | `announcement`              | Shows the new banner, or removes it. The event carries the banner, so the client makes no request. |
| A logo is uploaded or reset                                                                      | `theme`                     | Loads `theme.json` again and applies it.                                                           |
| The web service starts with changed options                                                      | `config`                    | Loads `config.json` again and applies it.                                                          |
| The web service starts with changed apps, theme, OIDC settings, scripts, styles or a new version | `page`                      | Shows a message asking the user to reload the page.                                                |
| `opencloud web reload-clients`                                                                   | `config`, `theme` or `page` | As above. With `--force`, the page reloads after a countdown.                                      |

```mermaid
flowchart LR
    Admin[Admin settings, logo upload, restart or command] --> Web[web service]
    Web -- event --> NATS[(NATS)]
    NATS --> SSE1[sse service]
    SSE1 -- SSE --> Browser[Web clients]
    Browser -- after a random wait --> Proxy[proxy]
    Proxy --> Web
```

So that not all clients act at the same moment, every event except the banner carries a **spread**: the longest time a client waits at random before it loads `config.json` or `theme.json`, or before it asks for a reload. See [Sizing for large deployments](#sizing-for-large-deployments).

### Changes at startup

When the web service starts, it compares its configuration with the one of its last start. For this, it keeps a fingerprint of the configuration and of the version of the web client in its NATS key-value store. If something has changed, it starts checking `WEB_CLIENT_RELOAD_DELAY` after the start, by default after one minute, so that clients have time to reconnect after a restart. It checks every 10 seconds, so the event follows up to 10 seconds after the delay. The very first start with this feature never sends an event, because there is nothing to compare with.

With several replicas of the web service, for example in Kubernetes, the event is sent once, and only when all running replicas use the same configuration. During a rolling update, old and new replicas run side by side; the clients are told after the update has finished, so that they don't load the old configuration from an old replica. A rollback is reported like any other change.

For this, every replica registers its configuration in the NATS key-value store and renews the entry every 10 seconds, as a sign of life. A replica that shut down cleanly removes its entry. The entry of a replica that crashed, or was killed, counts as gone once it hasn't been renewed for 30 seconds.

| Situation                                                                                          | When the clients are told                                        |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| A single web service starts with a changed configuration                                           | `WEB_CLIENT_RELOAD_DELAY` after the start, plus up to 10 seconds |
| Rolling update                                                                                     | Up to 10 seconds after the last old replica has shut down        |
| Rolling update, an old replica crashed                                                             | About 20 to 40 seconds after the crash                           |
| Replicas with different configurations keep running, for example an old pod that doesn't terminate | Not until it is gone                                             |
| More replicas with the same configuration, for example when scaling out                            | Never, nothing has changed                                       |

A browser that reloaded the page after the change already has the new state: it isn't asked to reload again when the event arrives, and a forced reload from this check skips it. A reload sent with `opencloud web reload-clients` reaches every browser.

### Clients that miss an event

Events sent while a client has no SSE connection are lost, for example while the proxy or the sse service restarts. When the connection is back, and also right after it opened for the first time, the client loads `config.json` again and catches up with changes of the options, the banner and the apps. It also notices a new version of the web client this way and asks the user to reload.

Clients without an SSE connection, such as visitors of public links, or all clients if SSE is disabled, don't get any events. They load `config.json` again when the window gets the focus, at most once a minute, and every five minutes while the page is visible. A logo change reaches them with the next page load.

The server answers an unchanged `config.json` with `304 Not Modified` and no body, so these checks are cheap.

### Forced reloads and uploads

With `--force`, the message shows a countdown and the page reloads when it ends, by default after 60 seconds. A browser tab with a running upload waits until the upload is complete, however long that takes, and the message tells the user so. Other tabs reload on time. The **Reload** button in the message always reloads at once.

## Requirements

- The `sse` service runs. It does by default.
- SSE is not disabled: `OC_DISABLE_SSE` or `FRONTEND_DISABLE_SSE` is not `true`.
- A reverse proxy in front of OpenCloud doesn't buffer or cut SSE connections. If it drops idle connections, set `SSE_KEEPALIVE_INTERVAL`.
- The web service can reach the event bus and its NATS key-value store. In a single OpenCloud container this works out of the box. If the web service runs on its own, configure the event bus with the `OC_EVENTS_*` variables (or `WEB_EVENTS_*`), like for the other services. If the web service can't reach the event bus, it serves the web client anyway and keeps trying to connect in the background for up to 15 minutes. Until it is connected, it sends no events, and the clients pick up changes with their own checks or the next page load. If it still can't connect after 15 minutes, it logs an error and sends no events until it is restarted.

## Configuration

The feature is on by default. All settings belong to the web service:

| Variable                           | Default | Description                                                                                                                                                                                              |
| ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WEB_CLIENT_RELOAD_ON_CHANGE`      | `true`  | Tell the clients about a changed configuration or version when the web service starts. With `false`, only the command sends `config`, `theme` and `page` events. Banner and logo events are always sent. |
| `WEB_CLIENT_RELOAD_DELAY`          | `1m`    | How long the web service waits after its start before it tells the clients.                                                                                                                              |
| `WEB_CLIENT_RELOAD_CONFIG_SPREAD`  | `30s`   | Spread for `config` and `theme` events. With the dynamic spread, the minimum.                                                                                                                            |
| `WEB_CLIENT_RELOAD_PAGE_SPREAD`    | `1m`    | Spread for `page` events. With the dynamic spread, the minimum.                                                                                                                                          |
| `WEB_CLIENT_RELOAD_DYNAMIC_SPREAD` | `false` | Compute the spread from the number of open connections, see below.                                                                                                                                       |
| `WEB_CLIENT_RELOAD_CONFIG_RATE`    | `300`   | With the dynamic spread: `config.json` or `theme.json` requests per second your installation can handle.                                                                                                 |
| `WEB_CLIENT_RELOAD_PAGE_RATE`      | `50`    | With the dynamic spread: page loads per second your installation can handle.                                                                                                                             |
| `WEB_CLIENT_RELOAD_MAX_SPREAD`     | `30m`   | With the dynamic spread: the longest spread it computes. `0` or a value above 24 hours means 30 minutes.                                                                                                 |

Durations use the Go format, for example `45s`, `5m` or `1h30m`.

Example for an `opencloud-compose` deployment, in the `.env` file:

```env
WEB_CLIENT_RELOAD_PAGE_SPREAD=3m
WEB_CLIENT_RELOAD_DYNAMIC_SPREAD=true
```

## Telling the clients manually

The command `opencloud web reload-clients` sends an event to all web clients. Use it, for example, after changing files of a theme on disk, or to make users reload after a fix:

```bash
# load config.json again
docker compose exec opencloud opencloud web reload-clients --mode=config

# load theme.json again
docker compose exec opencloud opencloud web reload-clients --mode=theme

# ask the users to reload the page
docker compose exec opencloud opencloud web reload-clients --mode=page

# reload the page after a countdown of two minutes, spread over five minutes
docker compose exec opencloud opencloud web reload-clients --mode=page --force --countdown 2m --spread 5m
```

| Option        | Description                                                                                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--mode`      | `config` (default), `theme` or `page`.                                                                                                                               |
| `--force`     | Only with `page`: reload after a countdown instead of asking. Tabs with a running upload wait for it.                                                                |
| `--countdown` | Duration of the countdown of a forced reload, at most one hour. Without it, the client uses 60 seconds.                                                              |
| `--spread`    | Spread for this event, for example `5m`, at most 24 hours. `0s` makes all clients act at once. Without it, the configured spread applies, and the command prints it. |

## Sizing for large deployments

Sending an event costs almost nothing: one message on NATS and a few hundred bytes per open connection. What costs is what the clients do afterwards, because they all do it within the spread:

| Mode                    | What each client does                    | Cost per client                                                                                                            |
| ----------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `announcement`          | Nothing, the banner is part of the event | None                                                                                                                       |
| `config`                | Loads `config.json` (a few KB)           | One small request                                                                                                          |
| `theme`                 | Loads `theme.json`                       | One small request                                                                                                          |
| `page`, same version    | Reloads the page                         | The page, `config.json`, the theme and about 10 to 20 API requests, some of them expensive, for example listing the spaces |
| `page` after an upgrade | As above, plus the new web client        | Additionally about 2.5 MB of JavaScript (compressed)                                                                       |

Without this feature, users reload over hours. With it, all reloads happen within the spread. If the spread is too short for your installation, the event creates exactly the load peak it is meant to avoid.

### Calculating the spread

```text
spread (seconds) = web clients ÷ requests per second your installation can handle
```

- **Web clients** means browser tabs, not users. A user with three tabs counts three times. As a starting point, take the number of users active at peak times and multiply by 1.5.
- **Requests per second** depends on your hardware and storage. For `config` and `theme`, it is the number of small, cheap requests per second. For `page`, it is the number of complete page loads per second, which is much lower. Measure it with a load test of your installation if you can. Otherwise start with the defaults (300 and 50) and lower them if the server struggles when an event is sent.

Examples with the default rates:

| Web clients | `config` spread (300/s)      | `page` spread (50/s)        |
| ----------- | ---------------------------- | --------------------------- |
| 500         | 2s (configured 30s applies)  | 10s (configured 1m applies) |
| 5,000       | 17s (configured 30s applies) | 100s                        |
| 10,000      | 34s                          | 200s, about 3.5 minutes     |
| 50,000      | about 3 minutes              | about 17 minutes            |

### Bandwidth after an upgrade

After an upgrade, every client also downloads the new web client:

```text
bandwidth = web clients × 2.5 MB ÷ spread (seconds)
```

For 10,000 clients and a spread of 200 seconds, that is 10,000 × 2.5 MB ÷ 200 s = 125 MB/s, about 1 Gbit/s. If your uplink can't carry that, extend the spread for the upgrade, for example with a longer `WEB_CLIENT_RELOAD_PAGE_SPREAD` while you upgrade. For 10,000 clients on a 200 Mbit/s uplink, that is 10,000 × 2.5 MB ÷ 25 MB/s = 1,000 seconds, about 17 minutes.

### Dynamic spread

Numbers of users change over the day and over the years. With `WEB_CLIENT_RELOAD_DYNAMIC_SPREAD=true`, the web service asks the sse service how many connections are open right before it sends an event, and computes the spread with the formula above:

```text
spread = maximum of (configured spread, open connections ÷ rate), but at most WEB_CLIENT_RELOAD_MAX_SPREAD
```

- `WEB_CLIENT_RELOAD_CONFIG_SPREAD` and `WEB_CLIENT_RELOAD_PAGE_SPREAD` stay the minimum, so small installations behave as before.
- `WEB_CLIENT_RELOAD_MAX_SPREAD` makes sure that a change still reaches everyone in reasonable time.
- If the sse service doesn't answer within one second, the configured spread applies and the web service logs a warning.
- Only clients with an SSE connection are counted. Clients without one don't get events anyway.

The command uses the same calculation, so `opencloud web reload-clients` shows the current number of open connections and the resulting spread, for example `10000 open connections, spread 3m20s.`

### Other load to consider

- **Checks of clients without SSE:** every visitor of a public link loads `config.json` about every five minutes while the page is visible. 1,000 such visitors cause about three requests per second, mostly answered with `304`.
- **Restart of the proxy or the sse service:** all clients reconnect within 30 to 45 seconds and then load `config.json` once. This is independent of the spread.
- **Several web replicas:** each replica renews a small entry in the NATS key-value store every 10 seconds. That is negligible.

## Security

- Only users with the permission to manage the announcement or the logo trigger events through the web interface or the API, the same permissions as before.
- The events contain no user data. A disabled or unpublished announcement is never sent.
- The command and the event bus need the NATS credentials of OpenCloud. Whoever has them can send events to all web clients, for example force a reload, so protect them like the other secrets of OpenCloud.
- The web client limits the values it gets: a spread of at most 24 hours and a countdown of at most one hour.

## Limits

- **Logo with the same file name:** browsers cache static files for `WEB_CACHE_TTL` (7 days by default). A new logo uploaded under the same file name may not be shown until the cache expires. Upload a new logo under a new file name.
- **Logo with several web replicas:** the logo is written to the theme directory of the replica that received the upload. Use a shared volume for `WEB_ASSET_THEMES_PATH`, so that all replicas serve it.
- **Missed events:** a client that misses a `page` event, for example because it was offline, notices the change with its next check: after the connection is back, or, without SSE, when the window gets the focus. Until then it keeps the old web client.
- **First start:** the first start with this feature only stores the fingerprint and sends nothing.

## Troubleshooting

**The web service logs:**

- `the web configuration has changed, telling the web clients` when it sends an event at startup.
- `could not count the open sse connections, using the fixed spread` when the dynamic spread is on but the sse service didn't answer.

**Check that events arrive** by opening an SSE connection yourself. This needs `PROXY_ENABLE_BASIC_AUTH=true` and is meant for test systems only:

```bash
curl -kN -u admin:password https://cloud.example.com/ocs/v2.php/apps/notifications/api/v1/notifications/sse
```

Events of this feature have the type `client-reload`. Then send one with `opencloud web reload-clients --mode=config --spread 0s`.

**No event after an update with several replicas:** the event is only sent when all running web replicas use the same configuration. Check that no old pod is still running, for example one stuck in `Terminating`. With the NATS command line tool (`nats`, for example from a `nats-box` container), you can see what is registered in the `web` bucket:

```bash
nats kv ls web                                   # one key client-reload.replicas.<host>-<suffix> per running replica
nats kv get web client-reload.replicas.<id>      # its fingerprint, host name and start time
nats kv get web client-reload.announced          # the fingerprint the clients were last told about
```

Replicas with different fingerprints use different configurations. The key starts with the host name of the replica, in Kubernetes the name of the pod, and the entry also holds its start time. Each web service logs its key at startup with the message `registered the web configuration of this replica`. An entry of a replica that is gone disappears within 30 seconds.

**Users don't see changes until they reload:** check that SSE is not disabled, that the reverse proxy passes SSE connections, and that the web service logs no errors about the event bus.
