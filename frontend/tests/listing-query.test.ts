import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  paramsToQuery,
  queryToParams,
} from '../src/features/listings/utils/query-params.ts';

const parse = (search: string) =>
  paramsToQuery(
    new URLSearchParams(search) as Parameters<typeof paramsToQuery>[0],
  );

test('size and finishing level survive a round trip through the URL', () => {
  const query = {
    smin: 80,
    smax: 200,
    finish: 'FULLY_FINISHED',
    ptype: 'VILLA',
    page: 2,
  };
  assert.deepEqual(parse(queryToParams(query).toString()), query);
});

test('links with labels become backend values', () => {
  assert.equal(parse('ptype=Apartment').ptype, 'APARTMENT');
  assert.equal(parse('finish=Semi-Finished').finish, 'SEMI_FINISHED');
});

test('values the backend does not know are dropped', () => {
  assert.deepEqual(parse('ptype=Studio&finish=shiny&smin=abc'), {});
});
