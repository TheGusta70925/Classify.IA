/**
 * @type {import('knex').Knex.Config}
 */
export default {
  client: 'pg',
  connection:
    process.env.DATABASE_URL ||
    'postgres://postgres:postgres@localhost:5432/atendimento',
  migrations: {
    directory: './migrations',
    extension: 'js',
  },
  seeds: {
    directory: './seeds',
    extension: 'js',
  },
};

