# @backstage-community/plugin-tech-radar

<img src="docs/screenshot.png" alt="Screenshot of Tech Radar plugin" />

The Backstage integration for the Tech Radar based on [Zalando's Tech Radar](https://opensource.zalando.com/tech-radar/) open sourced on [GitHub](https://github.com/zalando/tech-radar). This is used at [Spotify](https://spotify.github.io) for visualizing the official guidelines of different areas of software development such as languages, frameworks, infrastructure and processes.

Read the [blog post on backstage.io about the Tech Radar](https://backstage.io/blog/2020/05/14/tech-radar-plugin).

## Purpose

Zalando has a fantastic description [on their website](https://opensource.zalando.com/tech-radar/):

> The Tech Radar is a tool to inspire and support engineering teams at Zalando to pick the best technologies for new projects; it provides a platform to share knowledge and experience in technologies, to reflect on technology decisions and continuously evolve our technology landscape. Based on the pioneering work of ThoughtWorks, our Tech Radar sets out the changes in technologies that are interesting in software development — changes that we think our engineering teams should pay attention to and consider using in their projects.

It serves and scales well for teams and companies of all sizes that want to have alignment across dozens of technologies and visualize it in a simple way.

## Getting Started

The Tech Radar can be used in two ways:

- **Simple (Recommended)** - This gives you an out-of-the-box Tech Radar experience. It lives on the `/tech-radar` URL of your Backstage installation.
- **Advanced** - This gives you the React UI component directly. It enables you to insert the Radar on your own layout or page for a more customized feel.

### Install

For either simple or advanced installations, you'll need to add the dependency using Yarn:

```bash
# From your Backstage root directory
yarn --cwd packages/app add @backstage-community/plugin-tech-radar
```

### Configuration

Modify your app routes to include the `TechRadarPage` component exported from the tech radar, for example:

```tsx
// In packages/app/src/App.tsx
import { TechRadarPage } from '@backstage-community/plugin-tech-radar';

const routes = (
  <FlatRoutes>
    {/* ...other routes */}
    <Route path="/tech-radar" element={<TechRadarPage />} />
  </FlatRoutes>
);
```

If you'd like to configure it more, see the `TechRadarPageProps` and `TechRadarComponentProps` types for options:

```ts
export type TechRadarPageProps = {
  title?: string;
  subtitle?: string;
  pageTitle?: string;
  id?: string;
};

export type TechRadarComponentProps = {
  id?: string;
} & HTMLAttributes<HTMLDivElement>;
```

#### Backstage UI styles

The Tech Radar is built with [Backstage UI](https://ui.backstage.io). Your app must import the Backstage UI styles once, or the radar won't be styled. Apps created from a recent Backstage template already do this, but older apps (on either frontend system) may not:

```ts
// In packages/app/src/index.tsx
import '@backstage/ui/css/styles.css';
```

### Radar properties

When defining the radar entries you can see the available properties on the file [model.ts](../tech-radar-common/src/model.ts)

## Tech radar data model

| Name        | Type                    | Description                                                          | Required? |
| ----------- | ----------------------- | -------------------------------------------------------------------- | --------- |
| `title`     | string                  | The title of the radar                                               | Yes       |
| `quadrants` | [quadrant[]](#quadrant) | The 4 quadrants of the radar, clockwise starting at the bottom right | Yes       |
| `rings`     | [ring[]](#ring)         | The radar rings, starting from the inside                            | Yes       |
| `entries`   | [entry[]](#entry)       | The radar entries                                                    | Yes       |

### quadrant

| Name   | Type   | Description              | Required? |
| ------ | ------ | ------------------------ | --------- |
| `id`   | string | The id of the quadrant   | Yes       |
| `name` | string | The name of the quadrant | Yes       |

### ring

| Name          | Type   | Description                                       | Required? |
| ------------- | ------ | ------------------------------------------------- | --------- |
| `id`          | string | The id of the ring                                | Yes       |
| `name`        | string | The name of the ring                              | Yes       |
| `color`       | string | The color of the ring and entries inside the ring | Yes       |
| `description` | string | Description of the Ring                           | No        |

### entry

| Name          | Type                    | Description                                     | Required? |
| ------------- | ----------------------- | ----------------------------------------------- | --------- |
| `id`          | string                  | The unique id from the entry                    | Yes       |
| `title`       | string                  | The title that is shown in the radar            | Yes       |
| `description` | string                  | The full description of the entry               | No        |
| key           | string                  | The entry key                                   | Yes       |
| `url`         | string                  | The URL to the entry internal or external page  | No        |
| `quadrant`    | string                  | The name of the quadrant connected to the entry | Yes       |
| `timeline`    | [timeline[]](#timeline) | Requires minimal one timeline entry             | Yes       |

### timeline

| Name          | Type   | Description                                                   | Required? |
| ------------- | ------ | ------------------------------------------------------------- | --------- |
| `moved`       | number | Possible values are: -1 (moved out), 0 (stayed), 1 (moved in) | Yes       |
| `ringId`      | string | The ring id                                                   | Yes       |
| `date`        | string | Date in format (YYYY-MM-dd)                                   | Yes       |
| `description` | string | A long description                                            | Yes       |

### Sample

This is a sample on how the JSON file could look like. A more detailed example can be found in the [sampleTechRadarResponse.json](../tech-radar-common/src/sampleTechRadarResponse.json) file.

```JSON
{
    "title": "Title of your Tech radar",
    "quadrants": [
        {
            "id": "1",
            "name": "Bottom right"
        },
        {
            "id": "2",
            "name": "Bottom left"
        },
        {
            "id": "3",
            "name": "Top left"
        },
        {
            "id": "4",
            "name": "Top right"
        }
    ],
    "rings": [
        {
            "id": "adopt",
            "name": "ADOPT",
            "color": "#93c47d"
        },
        {
            "id": "trial",
            "name": "TRIAL",
            "color": "#93d2c2"
        },
        {
            "id": "assess",
            "name": "ASSESS",
            "color": "#fbdb84"
        },
        {
            "id": "hold",
            "name": "HOLD",
            "color": "#efafa9"
        }
    ],
    "entries": [
        {
            "id": "typescript",
            "title": "Typescript",
            "description": "Long description for Typescript",
            "key": "typescript",
            "url": "#",
            "quadrant": "1",
            "timeline": [
                {
                    "moved": 1,
                    "ringId": "adopt",
                    "date": "2022-02-08",
                    "description": "Long description for adopt"
                },
                {
                    "moved": 0,
                    "ringId": "trial",
                    "date": "2022-02-06",
                    "description": "Long description for trial"
                }
            ]
        },
        ...
    ]
}
```

## Frequently Asked Questions

### Who created the Tech Radar?

[ThoughtWorks](https://thoughtworks.com/radar) created the Tech Radar concept, and [Zalando created the visualization](https://opensource.zalando.com/tech-radar/) that we use at Spotify and in this plugin.

### How do I load in my own data?

There are two ways to load data into the `Tech Radar` plugin:

1. **Default Implementation (Recommended)**: The default implementation requires installing the `@backstage-community/plugin-tech-radar-backend` plugin. The default API will attempt to load data from a specified git url.

2. **Custom Implementation**: Implement a custom version of the `TechRadarApi` interface. This allows for more control over how your data is loaded. If both methods are implemented, the custom interface will take precedence.

#### Option A: Install the Tech Radar Backend Plugin

Follow the instructions [here](../tech-radar-backend/README.md) to configure the backend to load data from a given URL.

#### Option B: Implementing the TechRadarApi

The `TechRadar` plugin uses the `techRadarApiRef` to get a client which implements the `TechRadarApi` interface. To control how your data is loaded, you'll need to provide a class that implements the `TechRadarApi` and override the `techRadarApiRef` in the `app/src/apis.ts`.

```ts
// app/src/lib/MyClient.ts
import {
  TechRadarApi,
  techRadarApiRef,
} from '@backstage-community/plugin-tech-radar';
import { TechRadarLoaderResponse } from '@backstage-community/plugin-tech-radar-common';

export class MyOwnClient implements TechRadarApi {
  async load(id: string | undefined): Promise<TechRadarLoaderResponse> {
    // if needed id prop can be used to fetch the correct data

    const data = await fetch('https://mydata.json').then(res => res.json());

    // For example, this converts the timeline dates into date objects
    return {
      ...data,
      entries: data.entries.map(entry => ({
        ...entry,
        timeline: entry.timeline.map(timeline => ({
          ...timeline,
          date: new Date(timeline.date),
        })),
      })),
    };

    // one could also optionally return hardcoded data inside the client
    // return {
    //   entries: [],
    //   rings: [],
    //   quadrants: []
    // };
  }
}

// app/src/apis.ts
import { MyOwnClient } from './lib/MyClient';
import { techRadarApiRef } from '@backstage-community/plugin-tech-radar';

export const apis: AnyApiFactory[] = [
  /*
  ...
  */
  createApiFactory(techRadarApiRef, new MyOwnClient()),
];
```

If using the [new alpha frontend system](https://backstage.io/docs/frontend-system/), the API implementation should use the ApiBlueprint syntax:

```ts
// app/src/App.tsx
const techRadarApi = ApiBlueprint.make({
  name: 'techRadarApi',
  params: {
    factory: createApiFactory(techRadarApiRef, new MyOwnClient()),
  },
});

export const app = createApp({
  features: [
    ...,
    createFrontendModule({
      pluginId: 'app',
      extensions: [
        ...
        techRadarApi,
      ],
    }),
  ],
});
```

### How do I write tests?

The TechRadarComponent accepts any props that a <div /> accepts. This complements well with the `data-testid` attribute and the `@testing-library/react` library we use in Backstage.

```tsx
<TechRadarComponent data-testid={'tech-radar-svg'} />

// Then, in your tests...
// const { getByTestId } = render(...);
// expect(getByTestId('tech-radar-svg')).toBeInTheDocument();
```

### How do I support multiple radars

The `TechRadarPage` and `TechRadarComponent` components both take an optional `id` prop which is subsequently passed to the `load` method of the API to distinguish which radar's data to load.

## Multiple radars

Install the `@backstage-community/plugin-tech-radar-backend` and mount the
`TechRadarIndexPage` and `TechRadarRadarPage` extensions. The index page lists
every radar; each radar renders at `/tech-radar/:radarId` using this plugin's
visualization.

Radars come from two places:

- **Config-defined radars** (`techRadar.radars` in `app-config.yaml`) are
  read-only. Their `source.url` is fetched with the instance's integrations
  credentials. The legacy `techRadar.url` config keeps working and becomes an
  implicit radar with id `default`.

  ```yaml
  techRadar:
    radars:
      - id: backend
        title: Backend Radar
        source:
          type: url
          url: https://github.com/my-org/my-radar-data/blob/main/radar.json
  ```

- **Database-managed radars** are created and edited in the UI (or through
  `POST/PUT/DELETE /api/tech-radar/v1/radars`) and require the
  `tech-radar.manage` permission. URL sources created through the API are
  fetched only when their host is allowlisted in `backend.reading.allow`.

Radar documents may use any of three dialects: the upstream loader-response
JSON, the Zalando-derived community format, or the Spotify internal radar
manifest. The community dialect tolerates extended `moved` values (`null`,
magnitudes, and word forms like `up`/`down`).

The backend requires PostgreSQL; migrations run automatically on startup. The
upstream single-radar `GET /api/tech-radar/data` endpoint is preserved as an
alias that serves the `default` (or only) radar.
