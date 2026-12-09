
## Deprecation Notice

| Deprecation Info | Deprecation Version | Removal Version | Deprecation Replacement |
|---|---|---|:---|
| The legacy audit log is replaced by the audit stream, enable it with OC_AUDIT_ENABLED. Without it, the audit service will not start once the legacy audit log is removed. | 9.3.0 | next-prod | AUDIT_OUTPUT_STDOUT |
| The legacy audit log is replaced by the audit stream, enable it with OC_AUDIT_ENABLED. Without it, the audit service will not start once the legacy audit log is removed. The audit stream writes to stdout or to an OpenTelemetry Collector, not to a file. | 9.3.0 | next-prod | AUDIT_OUTPUT_OTLP_ENDPOINT |
| The legacy audit log is replaced by the audit stream, enable it with OC_AUDIT_ENABLED. Without it, the audit service will not start once the legacy audit log is removed. The audit stream writes to stdout or to an OpenTelemetry Collector, not to a file. | 9.3.0 | next-prod | AUDIT_OUTPUT_OTLP_ENDPOINT |
| The legacy audit log is replaced by the audit stream, enable it with OC_AUDIT_ENABLED. Without it, the audit service will not start once the legacy audit log is removed. The audit stream always writes JSON. | 9.3.0 | next-prod |  |

## Environment variables for the **audit** service

| Name | Introduction Version | Type | Description | Default Value |
|---|---|---|---|:---|
|`OC_LOG_LEVEL`<br/>`AUDIT_LOG_LEVEL`| 1.0.0 |string|`The log level. Valid values are: 'panic', 'fatal', 'error', 'warn', 'info', 'debug', 'trace'.`|`"error"`|
|`AUDIT_DEBUG_ADDR`| 1.0.0 |string|`Bind address of the debug server, where metrics, health, config and debug endpoints will be exposed.`|`"127.0.0.1:9229"`|
|`AUDIT_DEBUG_TOKEN`| 1.0.0 |string|`Token to secure the metrics endpoint.`|`""`|
|`AUDIT_DEBUG_PPROF`| 1.0.0 |bool|`Enables pprof, which can be used for profiling.`|`"false"`|
|`AUDIT_DEBUG_ZPAGES`| 1.0.0 |bool|`Enables zpages, which can be used for collecting and viewing in-memory traces.`|`"false"`|
|`OC_EVENTS_ENDPOINT`<br/>`AUDIT_EVENTS_ENDPOINT`| 1.0.0 |string|`The address of the event system. The event system is the message queuing service. It is used as message broker for the microservice architecture.`|`"127.0.0.1:9233"`|
|`OC_EVENTS_CLUSTER`<br/>`AUDIT_EVENTS_CLUSTER`| 1.0.0 |string|`The clusterID of the event system. The event system is the message queuing service. It is used as message broker for the microservice architecture. Mandatory when using NATS as event system.`|`"opencloud-cluster"`|
|`OC_INSECURE`<br/>`OC_EVENTS_TLS_INSECURE`<br/>`AUDIT_EVENTS_TLS_INSECURE`| 1.0.0 |bool|`Whether to verify the server TLS certificates.`|`"false"`|
|`OC_EVENTS_TLS_ROOT_CA_CERTIFICATE`<br/>`AUDIT_EVENTS_TLS_ROOT_CA_CERTIFICATE`| 1.0.0 |string|`The root CA certificate used to validate the server's TLS certificate. If provided AUDIT_EVENTS_TLS_INSECURE will be seen as false.`|`""`|
|`OC_EVENTS_ENABLE_TLS`<br/>`AUDIT_EVENTS_ENABLE_TLS`| 1.0.0 |bool|`Enable TLS for the connection to the events broker. The events broker is the OpenCloud service which receives and delivers events between the services.`|`"false"`|
|`OC_EVENTS_AUTH_USERNAME`<br/>`AUDIT_EVENTS_AUTH_USERNAME`| 1.0.0 |string|`The username to authenticate with the events broker. The events broker is the OpenCloud service which receives and delivers events between the services.`|`""`|
|`OC_EVENTS_AUTH_PASSWORD`<br/>`AUDIT_EVENTS_AUTH_PASSWORD`| 1.0.0 |string|`The password to authenticate with the events broker. The events broker is the OpenCloud service which receives and delivers events between the services.`|`""`|
|`OC_AUDIT_ENABLED`<br/>`AUDIT_STREAM_ENABLED`| 9.3.0 |bool|`Write the audit records of the audit stream. OC_AUDIT_ENABLED also makes the services emit them. If false, the deprecated legacy audit log runs instead, with the AUDIT_LOG_TO_CONSOLE, AUDIT_LOG_TO_FILE, AUDIT_FILEPATH and AUDIT_FORMAT settings.`|`"false"`|
|`AUDIT_STREAM_REPLICAS`| 9.3.0 |int|`Number of replicas of the audit stream in a clustered NATS. Use 3 in production clusters.`|`"1"`|
|`AUDIT_STREAM_MAX_AGE`| 9.3.0 |Duration|`How long audit events stay in the stream. The stream is a buffer for outages of the audit service, not the archive. See the Environment Variable Types description for more details.`|`"168h0m0s"`|
|`AUDIT_OUTPUT_STDOUT`| 9.3.0 |bool|`Write the audit records to stdout, one JSON record per line.`|`"true"`|
|`AUDIT_OUTPUT_OTLP_ENDPOINT`| 9.3.0 |string|`Address of an OpenTelemetry Collector to send the audit records to as OTLP logs over gRPC, e.g. 'otel-collector:4317'. Empty disables the output.`|`""`|
|`AUDIT_OUTPUT_OTLP_INSECURE`| 9.3.0 |bool|`Connect to the OpenTelemetry Collector without TLS.`|`"false"`|
|`AUDIT_LOG_TO_CONSOLE`| 1.0.0 |bool|`Logs to stdout if set to 'true'. Independent of the LOG_TO_FILE option. Only used by the legacy audit log.`|`"true"`|
|`AUDIT_LOG_TO_FILE`| 1.0.0 |bool|`Logs to file if set to 'true'. Independent of the LOG_TO_CONSOLE option. Only used by the legacy audit log.`|`"false"`|
|`AUDIT_FILEPATH`| 1.0.0 |string|`Filepath of the logfile. Mandatory if LOG_TO_FILE is set to 'true'. Only used by the legacy audit log.`|`""`|
|`AUDIT_FORMAT`| 1.0.0 |string|`Log format. Supported values are '' (empty) and 'json'. Using 'json' is advised, '' (empty) renders the 'minimal' format. See the text description for more details. Only used by the legacy audit log.`|`"json"`|
