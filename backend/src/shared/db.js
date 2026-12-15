import knex from 'knex';

/**
 * Creates a Knex PostgreSQL database instance.
 *
 * @param {string} connectionString
 * @returns {import('knex').Knex}
 */
export function createDb(connectionString) {
  return knex({
    client: 'pg',
    connection: connectionString,
  });
}

