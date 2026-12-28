# Monitoring

Boundaries Map is watched from two places:

- **Inside:** a monitoring stack on the API server. It explains *why* something is wrong.
- **Outside:** a small checker on a separate server, with a different cloud provider. It sees
  what a visitor sees, and it keeps working when the API server doesn't.

A monitor can't report that its own server is down. That is why there are two.

This repository is public. The outside monitor's address, who receives alerts, and all
credentials are kept out of it on purpose. Please keep it that way when editing this page.

## What can break

The map depends on three services that fail independently:

| Part | Runs on | If it fails |
|---|---|---|
| Web page (`boundaries.beta.nyc`) | GitHub Pages | Nothing loads |
| API and database (`bm-api.beta.nyc`) | Our server | The page loads, with no boundaries |
| Base map | Mapbox | Boundaries may have no streets under them, or the map may not start |

## Inside: the stack in this repo

Defined in [`infra/compose`](../infra/compose), under the `monitoring` profile.

| Tool | Job |
|---|---|
| Prometheus | Collects numbers from the API, the server and the containers. Keeps 14 days |
| node-exporter, cAdvisor | Supply the server and container numbers |
| Alloy and Loki | Collect and store logs |
| Grafana | Shows the dashboard and sends alert email |

Grafana alerts on five things: the API stops answering Prometheus, more than 5 server errors in
10 minutes, disk over 80% full, available memory under 10%, and swap over half used. The rules
are in [`alerting.yaml`](../infra/compose/grafana/provisioning/alerting/alerting.yaml).

Grafana and `/metrics` are not reachable from the internet. Nothing below needs that to change.

## Outside: what a visitor sees

Every five minutes, the outside monitor makes a few small requests to public addresses:

| Check | Passes when | Catches |
|---|---|---|
| Site | The page loads, and so does the script it points to | Failed or partial deploy, DNS or certificate trouble |
| API | `/health` answers `{"status":"ok"}` | API, database or whole server down |
| Data | `/bounds_new?id=uhf` returns coordinates, and lets `boundaries.beta.nyc` read them | Empty or missing layer, blocked cross-origin requests |

The data check reads the content because the status code isn't enough. `/bounds_new` answers
HTTP 200 with `["Not found",404]` when a layer has no rows. It uses `uhf` because that layer is
small, about 64 KB.

Results appear on a private web dashboard, [Gatus](https://github.com/TwiN/gatus), next to
BetaNYC's other maps and services.

**Status:** a seven-day trial, December 28, 2026 to January 4, 2027. The outside monitor
doesn't send alerts yet.

### Not covered yet

- Whether the map draws in a real browser, including the Mapbox base map
- Whether every layer is present (only `uhf` is checked)
- Whether the boundary data is current

## Growing it (proposed)

Each step is useful alone, and none has been agreed yet.

1. **Alerts from outside.** Send one message when a check fails and one when it recovers, to a
   different channel from Grafana's email. One broken channel then can't hide both.
2. **Watch each other.** The outside monitor already watches this server. In return, it would
   publish a tiny public file holding only the time of its last run. Prometheus here would read
   it through [blackbox exporter](https://github.com/prometheus/blackbox_exporter) or a similar
   tool, and Grafana would email if the file went stale.
3. **Browser check.** Open the map in a real browser on a schedule and after each deploy, choose
   a boundary type, and confirm it draws. GitHub Actions can run this, off both servers.
4. **Mirror the stack.** Reuse this repo's Prometheus, Loki, Alloy and Grafana setup on a second
   server for BetaNYC's other services. The same tools and alert rules would then work in both
   places. Memory limits for the monitoring containers add up to about 2.1 GB, so it needs a
   larger server than the outside checker uses now.

Mirroring means the same setup, not shared data. Each side keeps its own metrics, logs and
credentials, so trouble on one side can't spread to the other.

## When something fails

| Outside | Inside | Look first at |
|---|---|---|
| Site fails, API passes | Quiet | The GitHub Pages deploy, then DNS |
| API fails | Alerting | The API and database logs in Loki |
| API fails | Quiet or unreachable | The server itself, Caddy, DNS or the certificate |
| Data fails, API passes | Quiet | The most recent data load, then the API's allowed origins |
| All pass, but people report trouble | Quiet | Mapbox, then the browser console |
