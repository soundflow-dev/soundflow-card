# Account and library access after an update

## No accounts shown in Library → Tracks

SoundFlow uses the Music Assistant Queue Actions integration (`mass_queue`) to
discover accounts and read each account's library. Version 1.0.9 understands both
the older `response` payload and the `result` payload returned by Queue Actions 1.0.

1. Check that the accounts work in Music Assistant itself. If Music Assistant asks
   you to sign in again, finish that step there first.
2. In Home Assistant → Settings → Devices & services, check **Music Assistant Queue
   Items / Queue Actions**. A failed connection here also prevents the card from
   listing accounts, even if the main Music Assistant integration works.
3. If its error mentions resolving `mass.local`, configure a reachable server URL
   using the integration's supported setup or discovery flow. Use your own Music
   Assistant server address, for example `http://<server-ip>:8095`, if that is the
   port exposed by your installation. Reuse the existing server entry rather than
   deleting and recreating it; this preserves entry IDs used by scripts.
4. Reload the dashboard after updating the card. HACS and manual installations
   must use JavaScript and gzip files from the same release. A stale compressed
   sidecar can otherwise make the browser keep executing the old code.

Do not post account tokens or credentials in issue reports.

## Existing Home Assistant library scripts

Card updates do not modify scripts or automations. If your script calls
`mass_queue.send_command` with `response_variable: tracks_resp`, it may also need
to accept both response formats. For example, inside a paginated library script:

```yaml
- variables:
    page_count: "{{ (tracks_resp.response | default(tracks_resp.result | default([]))) | count }}"
    all_uris: >-
      {{ all_uris + ((tracks_resp.response | default(tracks_resp.result | default([])))
         | map(attribute='uri') | select('string') | list) }}
```

This example assumes `all_uris` was initialized to an empty list and the service
call stored its response in `tracks_resp`. Adapt it to your script; it is not a
complete script to run on its own.
