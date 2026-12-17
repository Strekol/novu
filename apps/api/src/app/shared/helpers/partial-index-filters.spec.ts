import { mongoose } from '@novu/dal';
import { expect } from 'chai';

/*
 * AWS DocumentDB rejects `$in` in partialFilterExpression, so such an index is never created there and
 * its uniqueness is not enforced. Lives in the API suite because libs/dal has no test runner.
 */
const ALLOWED = new Set([
  // providerId is not in the key: one index per provider would allow a routing key under two providers.
  'Integration:credentials.inboxRoutingKey',
]);

function usesIn(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;

  return Object.entries(value).some(([key, nested]) => key === '$in' || usesIn(nested));
}

describe('Mongoose partial indexes', () => {
  it('never use $in in partialFilterExpression', () => {
    const offenders = Object.values(mongoose.models).flatMap((model) =>
      model.schema
        .indexes()
        .filter(([, options]) => usesIn(options?.partialFilterExpression))
        .map(([keys]) => `${model.modelName}:${Object.keys(keys).join(',')}`)
        .filter((id) => !ALLOWED.has(id))
    );

    expect(Object.keys(mongoose.models)).to.include('Preferences');
    expect(offenders).to.deep.equal([]);
  });
});
