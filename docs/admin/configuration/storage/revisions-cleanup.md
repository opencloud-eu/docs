---
sidebar_position: 5
id: storage-revisions-cleanup
title: 'Cleaning Up Old Versions'
description: How OpenCloud deletes old file versions according to a cleanup strategy
draft: false
---

# Cleaning Up Old Versions

Every time a file is changed in OpenCloud, the previous content is kept as a version. Users can see these versions in the web interface and restore an earlier one, for example after saving a document by mistake.

This is the case as long as versioning is enabled, which it is by default. Versioning can be turned off by setting `OC_DISABLE_VERSIONING` to `true`, see the [global environment variables](../../../dev/server/configuration/global-envvars.mdx). A changed file then simply replaces its previous content, and no new versions are created.

Without a cleanup, OpenCloud keeps every version forever. On a server where files change often, the versions can take up much more space than the files themselves: a document that is saved twenty times a day has thousands of versions after a year, and every one of them is a full copy of the file at that time.

The version cleanup deletes old versions according to a **cleanup strategy** that you choose, for example "keep the 10 newest versions", "delete versions older than 90 days", or "keep everything from the last week, and fewer versions the older they get". It works with all storage drivers: PosixFS, DecomposedFS and DecomposedS3.

The cleanup is **disabled by default**. No file versions are deleted until you configure a strategy.

:::note

The configuration and the commands call versions _revisions_, for example `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`. Both words mean the same thing.

:::

## How the Cleanup Works

### When the Cleanup Runs

Once a strategy is configured, OpenCloud applies it to a file whenever the file gets a new version:

- when a user uploads new content for an existing file, as soon as the upload is complete. If the upload is checked first, for example by the antivirus scanner, the cleanup runs once the check has passed.
- when a user restores an earlier version. The version that holds the content from just before the restore is kept, so that the restore can be undone, see [After a Restore](#after-a-restore) below.
- with PosixFS in [collaborative mode](./posixfs.md#posixfs-collaborative-mode), when a file is changed directly in the file system and OpenCloud picks up the change. This only creates a version if `STORAGE_USERS_POSIX_ENABLE_FS_REVISIONS` is set to `true`, which is not the default.

The cleanup only looks at the file that got the new version. Files that are never changed again keep all their versions, even if the strategy would delete some of them. To clean those up too, or to apply a different strategy once, use the [command to clean up versions on demand](../../maintenance/maintenance-commands.md#clean-up-old-file-versions).

The cleanup skips a file while an upload to it is still being checked. It cleans up that file with its next version.

### After a Restore

When a user restores an earlier version, the content the file had until then becomes a version. The cleanup keeps this version for as long as the file has the restored content, whatever the strategy says. That way, the user can always undo the restore.

Usually, the strategy would keep this version anyway, as it is the newest one. But not always. An example with `auto`, which keeps only the oldest version of each time slot:

1. At 10:00:00, a user saves a document. The previous content becomes a version.
2. At 10:00:05, the user restores an earlier version, by mistake. The content saved at 10:00:00 becomes a version.
3. Both versions were created within the same slot of 10 seconds. `auto` would keep the one from 10:00:00 and delete the one from the restore, and with it the content the document had until a few seconds ago. Instead, it is kept.
4. The user notices the mistake and restores that version again.

The same goes for `0`, which deletes all versions, and for a duration: as long as the file has the restored content, `30d` doesn't delete the version from the restore, not even after 30 days.

The protection ends as soon as the file is changed again: by an upload, by another restore, or with PosixFS, by a change in the file system. From then on, the version is treated like any other, and the next cleanup applies the strategy to it.

So, for every restored file, at most one version is kept beyond what the strategy allows, until the file is changed again.

### The Cleanup Runs in the Background

With the default settings, the cleanup doesn't slow down uploads. When a file gets a new version, OpenCloud puts the file into a queue, and background workers clean up the files in the queue one after the other. Usually, the cleanup is done a moment after the upload.

Two settings change this, and can make uploads slower: with `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC` set to `false`, an upload waits until the cleanup of the file is done, and with `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL` set to `block`, an upload waits for room in the queue when the queue is full. See [Background Workers](#background-workers) below.

If a file gets several new versions while it waits in the queue, it is cleaned up only once.

## Turning the Cleanup On

The cleanup is configured with environment variables of the OpenCloud service. The most important one is `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`, which sets the strategy. Personal spaces and project spaces can have strategies of their own, see [Personal Spaces and Project Spaces](#personal-spaces-and-project-spaces). All variables are listed in the [environment variables of the storage-users service](../../../dev/server/services/storage-users/env-vars.mdx).

### With OpenCloud Compose

If you run OpenCloud with [OpenCloud Compose](https://github.com/opencloud-eu/opencloud-compose), create a file of your own for the setting, for example `revisions-cleanup.yml` in your `opencloud-compose` directory. That way, your setting is kept when you update OpenCloud Compose.

```bash
nano opencloud-compose/revisions-cleanup.yml
```

Set the strategy for the `opencloud` service. In this example, OpenCloud keeps all versions from the last 7 days, keeps fewer versions the older they get, and deletes versions older than 90 days (the strategies are explained below):

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY: '7d, auto, 90d'
      STORAGE_USERS_FILEMETADATA_CACHE_STORE: 'nats-js-kv'
```

The second setting is only needed for the [command to clean up versions on demand](../../maintenance/maintenance-commands.md#clean-up-old-file-versions). It makes OpenCloud keep its cache of file metadata in NATS, where the command can update it, instead of in the memory of the OpenCloud process. Without it, the command refuses to delete versions, see [Share the file metadata cache](../../maintenance/maintenance-commands.md#share-the-file-metadata-cache). If you never run the command, you can leave it out.

Then add the file to the `COMPOSE_FILE` variable in your `.env` file, at the end of the list. For example, if your `.env` file has

```env
COMPOSE_FILE=docker-compose.yml:traefik/opencloud.yml
```

change it to

```env
COMPOSE_FILE=docker-compose.yml:traefik/opencloud.yml:revisions-cleanup.yml
```

Restart OpenCloud to apply the change:

```bash
docker compose down
docker compose up -d
```

### With Other Installations

Set the environment variable for the OpenCloud process. How you do that depends on how you run OpenCloud. The spaces after the commas are optional: `7d,auto,90d` is the same strategy as `7d, auto, 90d`. Without spaces, the value needs no quotes, which avoids mistakes, so the following examples leave them out.

In a systemd unit, for example in a drop-in file that you create with `systemctl edit` and the name of your OpenCloud unit:

```ini
[Service]
Environment=STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY=7d,auto,90d
```

If you prefer the strategy with spaces, put the whole assignment in double quotes: `Environment="STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY=7d, auto, 90d"`.

In an environment file, for example one that your systemd unit reads with `EnvironmentFile=`, or one that you pass to `docker run` with `--env-file`. If you want to run the [cleanup command](../../maintenance/maintenance-commands.md#clean-up-old-file-versions) by hand or with cron, prefer an environment file to `Environment=` lines: the command needs the same settings as OpenCloud, and it can load the same file, while `Environment=` lines only reach the OpenCloud service.

```env
STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY=7d,auto,90d
```

When you start the container with `docker run` directly:

```bash
docker run -e STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY=7d,auto,90d ...
```

With spaces, quote the value for the shell: `-e 'STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY=7d, auto, 90d'`.

Then restart OpenCloud. After changing a systemd unit, run `systemctl daemon-reload` first.

If you want to use the [command to clean up versions on demand](../../maintenance/maintenance-commands.md#clean-up-old-file-versions), also set `STORAGE_USERS_FILEMETADATA_CACHE_STORE` to `nats-js-kv` in the same way, see [Share the file metadata cache](../../maintenance/maintenance-commands.md#share-the-file-metadata-cache).

### Checking the Configuration

OpenCloud checks the strategy when it starts. If the strategy is invalid, for example because of a typo, the storage-users service doesn't start, and its log says what is wrong with the strategy. This is deliberate: a strategy that is silently ignored, or that deletes more than intended, would be worse.

To see what a strategy would delete before you configure it, run the cleanup command with `--dry-run`, see [Trying Out a Strategy](#trying-out-a-strategy) below.

## Choosing a Strategy

### Numbers and Durations

A strategy is made of up to three parts, separated by commas. Each part is one of these:

- **A number**, for example `10`, means a number of versions, counted from the newest one. `10` means "the 10 newest versions".
- **A duration**, for example `30d`, means the versions from that period of time, counted back from now. The units are `w` (weeks), `d` (days), `h` (hours), `m` (minutes) and `s` (seconds). `30d` means "the versions of the last 30 days".
- **`auto`** thins out the versions: the older the versions are, the fewer of them are kept. It is explained in more detail below.

The spaces after the commas are optional: `5, 30d` and `5,30d` are the same.

### The Example File

The examples below all use the same file, a report that was worked on over several months. Today is October 21 at 15:00, and the report has these 8 versions, besides its current content. Each version was created when the report was saved, and holds the content it had until then:

| Version | Created on                                |
| ------- | ----------------------------------------- |
| 1       | October 21, 14:50 (10 minutes ago)        |
| 2       | October 21, 14:20                         |
| 3       | October 21, 11:05                         |
| 4       | October 20, 16:30 (yesterday)             |
| 5       | October 14, 10:00 (one week ago)          |
| 6       | September 30, 09:00 (three weeks ago)     |
| 7       | August 12, 13:00 (ten weeks ago)          |
| 8       | April 2, 08:00 (more than six months ago) |

The current content of a file is never deleted by the cleanup, whatever the strategy. Only versions are.

The cleanup goes by the time a version was created. The version list in the web interface shows another date for each version, the time its content was saved, see [How Old Is a Version?](#how-old-is-a-version).

### Keeping a Number of Versions: `10`

A single number keeps that many versions and deletes all older ones.

With `5`, OpenCloud keeps versions 1 to 5 and deletes versions 6, 7 and 8. With `10`, all 8 versions are kept, as the report has fewer than 10.

`0` deletes all versions of every file that gets a new version, except for the version [protected after a restore](#after-a-restore). Unlike turning versioning off with `OC_DISABLE_VERSIONING`, this also deletes the versions that already exist.

### Keeping Versions for a Period of Time: `30d`

A single duration keeps the versions of that period and deletes the older ones.

With `30d`, the period starts on September 21 at 15:00. Versions 1 to 6 are kept, versions 7 and 8 are deleted. With `14d`, the period starts on October 7, so versions 1 to 5 are kept and versions 6 to 8 are deleted.

A version is as old as the time since it was created, see [How Old Is a Version?](#how-old-is-a-version). With `30d`, the content a file had before a change is kept for 30 days after the change, however old that content was.

### Counting From Midnight: `1D`

A duration in days or weeks counts back from the current time by default: `1d` means the last 24 hours. With an uppercase unit, `D` or `W`, it counts from midnight instead, in the local time zone of the server (see [Time Zone](#time-zone)): `1D` means "since yesterday at 00:00", `0D` means "since today at 00:00", and `1W` "since 00:00 seven days ago".

For the report, `1d` keeps the versions since yesterday at 15:00, which are versions 1 to 4. `1D` keeps the versions since yesterday at 00:00, which are also versions 1 to 4. The difference shows for a version created yesterday at 09:00: `1d` deletes it, as it is older than 24 hours, while `1D` keeps it, because it is from yesterday.

### Thinning Out Versions: `auto`

`auto` keeps fewer versions the older they get. It divides time into slots, and keeps the oldest version of each slot:

| Age of the version | `auto` keeps                 |
| ------------------ | ---------------------------- |
| less than a minute | one version every 10 seconds |
| less than an hour  | one version per minute       |
| less than a day    | one version per hour         |
| less than 30 days  | one version per day          |
| older              | one version per week         |

The slots follow the calendar and the clock in the local time zone of the server (see [Time Zone](#time-zone)): a day starts at midnight, a week on Monday at midnight, and an hour at the full hour, also on the days when daylight saving time begins or ends.

`auto` never deletes the only version of a slot. It deletes versions that were created shortly after each other, of which it only needs one.

For the report, `auto` keeps all 8 versions: each one is the only version in its slot. Version 2 and version 1 are only 30 minutes apart, but they are less than an hour old, so each of them has a slot of one minute.

Here is an example where `auto` makes a difference. A user edits a presentation yesterday afternoon and saves it six times between 14:00 and 14:05. Each save makes the previous content a version, so there are six versions, created between 14:00 and 14:05. Today, they are more than a day old, so they share one slot, the one for yesterday. `auto` keeps the oldest of them, the one created at 14:00, which holds the presentation as it was before the user started editing it. It deletes the other five, which hold the intermediate states of those five minutes. The state from 14:05 is still there, as the current content or as a later version. If the user had saved the presentation six times within the last few minutes, `auto` would still keep all six for now, and thin them out later as they get older.

Why the oldest of a slot, not the newest? The oldest version of a slot holds the content the file had when the slot began, which may have been there for a long time. Keeping the newest instead would delete that content as soon as a user saves the file twice within a few seconds.

`auto` alone never deletes a version that is the only one of its week. Over the years, a file that changes every week keeps one version per week.

### Combining a Number and a Duration: `5, 30d`

With two parts, the first part sets what is always kept, and the second part sets what is deleted:

- `5, 30d` deletes versions older than 30 days, but always keeps the 5 newest versions, however old they are.
- `7d, 10` keeps the 10 newest versions, and also every version from the last 7 days, even if there are more than 10 of them.

Let's look at the report again. Today is October 21 at 15:00:

| Version | Created on                                |
| ------- | ----------------------------------------- |
| 1       | October 21, 14:50 (10 minutes ago)        |
| 2       | October 21, 14:20                         |
| 3       | October 21, 11:05                         |
| 4       | October 20, 16:30 (yesterday)             |
| 5       | October 14, 10:00 (one week ago)          |
| 6       | September 30, 09:00 (three weeks ago)     |
| 7       | August 12, 13:00 (ten weeks ago)          |
| 8       | April 2, 08:00 (more than six months ago) |

For the report, `5, 30d` keeps versions 1 to 6: versions 1 to 5 are the 5 newest, and version 6 is from the last 30 days. Versions 7 and 8 are deleted.

`5, 30d` is a good choice for files that are rarely changed. Take a contract that was edited a few times in spring and then put aside. When someone changes it again in October, the versions from spring are months old. `30d` alone would delete all of them, and keep only the version created by the October change. `5, 30d` keeps the 5 newest, so the contract can still be restored to how it was during the spring.

One part must be a number and the other a duration. Two numbers or two durations, like `5, 10`, are rejected, as one of them would have no effect: `5, 10` is the same as `10`. The error message tells you which value to use instead.

The versions of the first part are always kept, whatever the second part says. The number counts all versions, including the ones the first part keeps anyway. For the report, which has 4 versions from the last 7 days:

- `7d, 5` keeps versions 1 to 5: versions 1 to 4 are from the last 7 days, and version 5 makes 5 versions in total. It doesn't keep 5 versions in addition to the 4 from the last 7 days.
- `7d, 2` keeps versions 1 to 4. They are from the last 7 days, so they are kept, although that's more than 2.

### Combining `auto` With a Number or a Duration

`auto` can be combined with a number or a duration before or after it:

- **`14d, auto`** keeps all versions of the last 14 days, and thins out the older ones with `auto`.
- **`auto, 90d`** deletes versions older than 90 days, and thins out the rest with `auto`.
- **`auto, 50`** keeps at most 50 versions, and thins them out with `auto`.
- **`7d, auto, 90d`** keeps all versions of the last 7 days, deletes versions older than 90 days, and thins out the versions in between.

For the report, `7d, auto, 90d` keeps versions 1 to 4, as they are from the last 7 days. Versions 5, 6 and 7 are between 7 and 90 days old, and `auto` keeps all three, as each is the only version of its slot. Version 8 is older than 90 days and is deleted.

With a number after `auto`, as in `auto, 50`, the number is applied first, and `auto` thins out the rest: `auto, 50` keeps at most 50 versions, and often fewer. It doesn't mean "thin out first, then keep 50 of what is left".

In `7d, auto, 90d` or `2, auto, 50`, the first value must be smaller than the last one, otherwise `auto` would never apply.

### Overview

| Strategy       | Meaning                                                                                 | Examples                         |
| -------------- | --------------------------------------------------------------------------------------- | -------------------------------- |
| `disabled`     | Keep all versions (the default)                                                         | `disabled`                       |
| `X`            | Delete everything beyond `X`                                                            | `10`, `30d`, `0`                 |
| `auto`         | Thin out versions the older they get                                                    | `auto`                           |
| `X, auto`      | Keep everything within `X`, thin out the older versions                                 | `14d, auto`                      |
| `auto, X`      | Delete everything beyond `X`, thin out the rest                                         | `auto, 90d`, `auto, 50`          |
| `X1, X2`       | Keep everything within `X1`, delete everything beyond `X2`; one number and one duration | `5, 30d`, `7d, 10`               |
| `X1, auto, X2` | Keep everything within `X1`, delete everything beyond `X2`, thin out in between         | `7d, auto, 90d`, `1D, auto, 30d` |

### Suggestions

Which strategy is right depends on how your users work and how much storage you have. Some starting points:

- **Keep everything recent, and a history for a few months:** `7d, auto, 90d`. Users can go back to any version of the last week, and to about one version per day or week for three months.
- **Save storage, but never lose the last few versions of a file:** `5, 30d`.
- **Limit the number of versions per file:** `auto, 50` or simply `20`. A [version protected after a restore](#after-a-restore) can be kept beyond this limit.
- **Keep a long history, but not every save:** `auto`. The number of versions grows slowly, by about one per week for files that keep changing.

## Personal Spaces and Project Spaces

`STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY` applies to all spaces. Personal spaces and project spaces can also have strategies of their own. For example, you may want to keep a long history of the files a team works on together in a project space, but fewer versions of the files each user keeps in their personal space.

| Variable                                            | Applies to                                   |
| --------------------------------------------------- | -------------------------------------------- |
| `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PERSONAL` | the personal spaces                          |
| `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PROJECT`  | the project spaces                           |
| `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`          | all spaces that the two above don't apply to |

Both take the same strategies as `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`, and their value can also be:

- **empty**, which is the default: the spaces of that type get the strategy of `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`, as if the variable wasn't there.
- **`disabled`**: all versions of the spaces of that type are kept, whatever `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY` says.

A file gets the strategy of the space it is in. A file that a user shares with others stays in the space of its owner, so it gets the strategy of that space: a file shared from a personal space gets the strategy of the personal spaces, also when the users it is shared with change it.

### Examples

Keep the versions of personal files for 30 days, but always the 5 newest, and thin out the versions in project spaces, keeping them for a year:

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PERSONAL: '5, 30d'
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PROJECT: '7d, auto, 52w'
```

Clean up only the project spaces, and keep all versions of personal files. `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY` keeps its default, `disabled`, so the personal spaces need no setting of their own:

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PROJECT: 'auto, 90d'
```

The other way around: one strategy for all spaces, except the personal spaces, which keep all their versions:

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY: '7d, auto, 90d'
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PERSONAL: 'disabled'
```

These examples are for OpenCloud Compose, in a file of your own, as described in [With OpenCloud Compose](#with-opencloud-compose). With other installations, set the variables in the same way as `STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY`, see [With Other Installations](#with-other-installations), for example in an environment file:

```env
STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PERSONAL=5,30d
STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY_PROJECT=7d,auto,52w
```

OpenCloud checks all three strategies when it starts. If one of them is invalid, the storage-users service doesn't start, and its log says which one, for example `invalid strategy for personal spaces`.

To see what a strategy for one type of space would delete before you configure it, see [Trying Out a Strategy](#trying-out-a-strategy).

## How Old Is a Version?

The age of a version is the time since it was created: when the file was changed, and its previous content became the version. OpenCloud records that time on the server when it creates the version.

It is _not_ the date that the version list in the web interface shows for the version. That date is when the content of the version was saved, as the app that saved it says, so it can be any date, also one in the future. For example, a desktop client that uploads a file keeps the modification time the file has on the user's computer.

For files that are changed often, the two dates are close together. For files that are left alone for a long time, they are far apart. An example:

1. On August 14, a user saves a document.
2. Nobody touches the document for two months.
3. On October 14, the user changes it. The content from August 14 becomes a version. The version list shows it as August 14.
4. The cleanup runs right after the change. For the cleanup, the version is a few seconds old.

With `30d`, this version is kept until November 13, 30 days after the change. So the content a file had before a change can always be restored for the duration of the strategy, however old that content was.

The cleanup also orders the versions by the time they were created, for example to find the 10 newest. A version whose content is dated in the future therefore doesn't count as the newest one, and can't push the actual newest versions out.

Versions created before OpenCloud recorded the time of their creation, that is, with an earlier version of OpenCloud, get an estimate instead: the time they were replaced, as far as OpenCloud can tell it from the dates of the newer versions and of the file. The estimate is never later than the current time.

## Time Zone

Some strategies depend on the time of day: `1D` and `1W` count from midnight, and `auto` divides time into hours, days and weeks. For all of them, OpenCloud uses the local time zone of the server:

- With `1D`, "yesterday at 00:00" is midnight in that time zone.
- A day of `auto` starts at midnight, a week on Monday at midnight, and an hour at the full hour, also on the days when daylight saving time begins or ends.
- The cleanup command prints its times in that time zone too, with their offset to UTC, for example `2026-11-19T00:00:00+01:00`.

The local time zone is the one set with the `TZ` environment variable. Without `TZ`, it is the time zone of the system, and without that, UTC. Containers usually have no time zone configured, so with OpenCloud Compose or `docker run`, OpenCloud uses UTC unless you set `TZ`.

An example, with the strategy `auto`: a user in Berlin saves a document at 00:30 and again at 23:30 on November 19, so there are two versions from that day. With the time zone `Europe/Berlin`, both are from November 19. Once they are more than a day old, they share the slot of that day, and `auto` keeps only the one from 00:30. In UTC, 00:30 in Berlin is 23:30 on November 18, so the two versions are on different days, and `auto` keeps both.

To set the time zone with OpenCloud Compose, add `TZ` to the same file as the strategy, see [With OpenCloud Compose](#with-opencloud-compose):

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY: '7d, auto, 90d'
      TZ: 'Europe/Berlin'
```

In other installations, set `TZ=Europe/Berlin` in the same way as the strategy, see [With Other Installations](#with-other-installations). On a server whose system time zone is already the right one, you don't need `TZ`. To use UTC on a server with another time zone, set `TZ=UTC`.

:::note
Run the [cleanup command](../../maintenance/maintenance-commands.md#clean-up-old-file-versions) with the same time zone as OpenCloud. Otherwise, it puts versions into other slots than OpenCloud, and deletes other versions than OpenCloud would. `docker compose exec` runs the command with the environment of the container, so it gets the same `TZ`. Without containers, load the same environment file for the command as for OpenCloud.
:::

## Trying Out a Strategy

Before you configure a strategy, or before you change it, you can see what it would delete. The cleanup command has a dry run, which deletes nothing and lists every version with what would happen to it and why:

```bash
docker compose exec opencloud opencloud storage-users revisions cleanup --all --strategy "7d, auto, 90d" --dry-run --verbose
```

For the report from above, the output would look like this (shortened, the lines for versions 3 to 7 are left out):

```plaintext
25b69780-5f39-43be-a7ac-a9b9e9fe4230 /Documents/report.odt (node 8a1c0e2f-6b4d-4f7a-9c3e-2d5b7f1a0c94): would delete 1 of 8 revisions (2.1 MiB), strategy "7d, auto, 90d" (--strategy)
  protected 2026-10-21T14:50:00+02:00   2.3 MiB  protected by "7d": newer than 2026-10-14T15:00:00+02:00
  protected 2026-10-21T14:20:00+02:00   2.3 MiB  protected by "7d": newer than 2026-10-14T15:00:00+02:00
  ...
  deleted   2026-04-02T08:00:00+02:00   2.1 MiB  deleted by "90d": older than 2026-07-23T15:00:00+02:00
```

`--strategy` applies the strategy to all spaces. To try out a strategy for the personal spaces or for the project spaces only, use `--strategy-personal` or `--strategy-project` instead. The other spaces then keep their configured strategy, and with `--verbose`, the output says which strategy each file got:

```bash
docker compose exec opencloud opencloud storage-users revisions cleanup --all --strategy-project "7d, auto, 52w" --dry-run --verbose
```

A dry run works with any configuration of the file metadata cache, as it deletes nothing. See [Clean up old file versions](../../maintenance/maintenance-commands.md#clean-up-old-file-versions) for all options of the command.

## Background Workers

The settings of the background workers rarely need to be changed. The defaults work for most installations.

| Variable                                                   | Default         | Meaning                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC`                    | `true`          | Clean up in background workers. With `false`, the cleanup runs right away, and the operation that created the new version, for example the upload, waits until the cleanup is done.                                                                                                                                                     |
| `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_WORKERS`            | `0` (automatic) | The number of background workers. Automatically, half the number of CPUs, and at least 2.                                                                                                                                                                                                                                               |
| `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_SIZE`         | `0` (automatic) | The number of files that can wait for a worker. Automatically, 64 per worker.                                                                                                                                                                                                                                                           |
| `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL`         | `drop`          | What happens when the queue is full. With `drop`, the cleanup of that file is skipped, and happens with its next version instead. With `block`, the operation that created the new version, for example the upload, waits until there is room in the queue, but at most for `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL_TIMEOUT`. |
| `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL_TIMEOUT` | `5s`            | How long `block` waits for room in the queue at most, for example `5s` or `1m`. After that, the cleanup of the file is skipped, as with `drop`. With `0`, `block` waits as long as it takes: no cleanup is ever skipped, but under heavy load, uploads can get slower and slower for as long as the load lasts.                         |

The queue only fills up under heavy load, when files get new versions faster than the workers can clean them up. By default, OpenCloud then skips the cleanup of the files that don't fit into the queue, so that uploads never wait for the cleanup.

A skipped cleanup isn't lost: the file is cleaned up with its next version, or by the [cleanup command](../../maintenance/maintenance-commands.md#clean-up-old-file-versions). Every skipped cleanup is logged as a warning, with the location of the file on disk:

```text
revision cleanup: queue is full, skipping the cleanup of this node until its next revision
```

If you see this warning often, add workers with `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_WORKERS`, or make the queue larger with `STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_SIZE`.

If you prefer to wait for room in the queue rather than to skip cleanups, use `block`. Uploads can then get slower under heavy load, but at most by the timeout. In this example, an upload waits up to 30 seconds:

```yaml
services:
  opencloud:
    environment:
      STORAGE_USERS_REVISIONS_CLEANUP_STRATEGY: '7d, auto, 90d'
      STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL: 'block'
      STORAGE_USERS_REVISIONS_CLEANUP_ASYNC_QUEUE_FULL_TIMEOUT: '30s'
```

When the timeout is over, the cleanup of the file is skipped, as with `drop`, and logged as a warning as well:

```text
revision cleanup: queue is still full after the timeout, skipping the cleanup of this node until its next revision
```

With a timeout of `0`, uploads wait as long as it takes, and no cleanup is ever skipped. Only use it if you can accept that uploads get slower and slower for as long as heavy load lasts.

When OpenCloud stops, cleanups that are already running are finished, and the cleanups still waiting in the queue are abandoned. The queue isn't stored anywhere, so these cleanups are **not resumed** when OpenCloud starts again. Each of these files is cleaned up with its next version, or by the [cleanup command](../../maintenance/maintenance-commands.md#clean-up-old-file-versions).

## Logs

For every file it deleted versions of, the cleanup writes a line at log level `info`: `revision cleanup: purged old revisions`, with the number and the size of the deleted versions. Nothing is logged for files where nothing was deleted.

At log level `debug`, every deleted version is logged as well, with the reason, for example `deleted by "30d": older than 2026-09-21T15:00:00Z`. See [Logging](../notifications-and-logging/logging.md) for how to set the log level.

## Things to Keep in Mind

- **Versions count towards the quota of a space.** Deleting old versions frees storage and quota.
- **The cleanup can't be undone.** Deleted versions are gone. Try a new strategy with a dry run first.
- **Versions that are not deleted stay as they are.** The cleanup never changes a version, it only deletes versions.
- **A restore keeps one version beyond the strategy.** The version created by a restore is kept until the file is changed again, see [After a Restore](#after-a-restore).
- **Turning versioning off is different.** Turning versioning off with `OC_DISABLE_VERSIONING` only stops creating new versions, while the existing ones are kept. The cleanup deletes existing versions, gradually, as files get new versions, or all at once with the [cleanup command](../../maintenance/maintenance-commands.md#clean-up-old-file-versions).
