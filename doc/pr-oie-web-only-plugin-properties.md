# How should web-only extensions store server-wide settings?

https://github.com/gibson9583/oie-web-client/issues/173

**Status (2026-12-22):** **Open** upstream. `gibson9583` replied (2026-12-02): register a Java backend for now; the proper fix belongs in OIE itself.

On OIE 4.7.0 with Web Support 1.3.0, my Flow UI extension has a
`webadmin/` folder and no Java `ServicePlugin`. Saving its server-wide settings
through `PUT /api/extensions/Flow%20UI/properties` produces:

```text
Error setting properties for service plugin that has not been loaded: name=Flow UI
```

The server source appears to persist the properties before trying to notify the
missing service. The [extension development guide](https://docs.openintegrationengine.org/engine/plugins.html#developing-extensions)
does not clarify whether this API supports extensions without a service.

Is this the supported way to store global settings for a web-only extension,
including them in Backup/Restore Config? If so, should the service notification be
skipped when no service is declared? Otherwise, what storage mechanism should we use?
