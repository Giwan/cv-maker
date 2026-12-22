# Multiple templates

> Later priority. Localisation lands first.

Currently one template, hard-coded in `src/pdf/`. The data model (JSON Resume)
and rendering are already separate; a template becomes its own renderer behind
`renderSession`. To be designed: template registration, where the client or
management chooses one, and per-template preview.
