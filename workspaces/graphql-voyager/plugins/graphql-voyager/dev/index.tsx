/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { createDevApp } from '@backstage/dev-utils';
import { buildSchema, graphql } from 'graphql';
import {
  GraphQLVoyagerEndpoints,
  graphQlVoyagerApiRef,
  graphqlVoyagerPlugin,
  GraphqlVoyagerPage,
} from '../src';

const schema = buildSchema(`
  type Query {
    "All books in the library"
    books: [Book!]!
    author(id: ID!): Author
  }

  type Mutation {
    addReview(bookId: ID!, rating: Int!, comment: String): Review
  }

  type Author {
    id: ID!
    name: String!
    books: [Book!]!
  }

  type Book {
    id: ID!
    title: String!
    genre: Genre
    author: Author!
    reviews: [Review!]!
  }

  type Review {
    id: ID!
    rating: Int!
    comment: String
    book: Book!
  }

  enum Genre {
    FICTION
    NON_FICTION
  }
`);

createDevApp()
  .registerPlugin(graphqlVoyagerPlugin)
  .registerApi({
    api: graphQlVoyagerApiRef,
    deps: {},
    factory: () =>
      GraphQLVoyagerEndpoints.from([
        {
          id: 'library',
          title: 'Library',
          introspectionErrorMessage: 'Unable to introspect the Library schema.',
          introspection: async (query: string) =>
            graphql({ schema, source: query }),
        },
        {
          id: 'unavailable',
          title: 'Unavailable',
          introspectionErrorMessage:
            'This endpoint always fails, to show the introspection error message.',
          introspection: async () => ({}),
        },
      ]),
  })
  .addPage({
    title: 'GraphQL Voyager',
    path: '/graphql-voyager',
    element: <GraphqlVoyagerPage />,
  })
  .render();
