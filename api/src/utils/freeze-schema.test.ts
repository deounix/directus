import type { SchemaOverview } from '@directus/types';
import { cloneDeep, isObject } from 'lodash-es';
import { expect, test } from 'vitest';
import { freezeSchema, unfreezeSchema } from './freeze-schema.js';

test('freeze empty schema', () => {
	const schema = freezeSchema({
		collections: {},
		relations: [],
	});

	expect(Object.isFrozen(schema)).toBe(true);

	let error;

	try {
		schema.collections['test'] = {} as any;
	} catch (err) {
		error = err;
	}

	expect(error).toBeInstanceOf(TypeError);
});

test('freeze schema with collection', () => {
	const schema = freezeSchema({
		collections: {
			test: {
				collection: 'test',
				fields: {},
			} as any,
		},
		relations: [],
	});

	expect(Object.isFrozen(schema.collections['test'])).toBe(true);

	let error;

	try {
		schema.collections['test']!.collection = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeInstanceOf(TypeError);
});

test('freeze schema with collection and field', () => {
	const schema = freezeSchema({
		collections: {
			test: {
				collection: 'test',
				fields: {
					id: {
						field: 'id',
					},
				},
			} as any,
		},
		relations: [],
	});

	expect(Object.isFrozen(schema.collections['test']!.fields['id'])).toBe(true);

	let error;

	try {
		schema.collections['test']!.fields['id']!.field = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeInstanceOf(TypeError);
});

test('freeze schema with relation', () => {
	const schema = freezeSchema({
		collections: {},
		relations: [
			{
				collection: 'test',
			} as any,
		],
	});

	expect(Object.isFrozen(schema.relations[0])).toBe(true);

	let error;

	try {
		schema.relations[0]!.collection = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeInstanceOf(TypeError);
});

test('freeze schema with relation and schema', () => {
	const schema = freezeSchema({
		collections: {},
		relations: [
			{
				collection: 'test',
				schema: {
					column: 'test',
				},
			} as any,
		],
	});

	expect(Object.isFrozen(schema.relations[0]!.schema!)).toBe(true);

	let error;

	try {
		schema.relations[0]!.schema!.column = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeInstanceOf(TypeError);
});

test('unfreeze schema with collection and field', () => {
	const frozen = freezeSchema({
		collections: {
			test: {
				collection: 'test',
				fields: {
					id: {
						field: 'id',
						special: [],
					},
				},
			} as any,
		},
		relations: [],
	});

	const schema = unfreezeSchema(frozen);

	expect(Object.isFrozen(schema.collections['test']!.fields['id'])).toBe(false);

	let error;

	try {
		schema.collections['test']!.fields['id']!.field = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeUndefined();
	expect(schema.collections['test']!.fields['id']!.field).toBe('changed');
});

test('unfreeze schema with relation and schema', () => {
	const frozen = freezeSchema({
		collections: {},
		relations: [
			{
				collection: 'test',
				schema: {
					column: 'test',
				},
			} as any,
		],
	});

	const schema = unfreezeSchema(frozen);

	expect(Object.isFrozen(schema.relations[0]!.schema!)).toBe(false);

	let error;

	try {
		schema.relations[0]!.schema!.column = 'changed';
	} catch (err) {
		error = err;
	}

	expect(error).toBeUndefined();
	expect(schema.relations[0]!.schema!.column).toBe('changed');
});

test('unfrozen schema equals a deep clone and shares nothing with the frozen schema', () => {
	const frozen = freezeSchema({
		collections: {
			articles: {
				collection: 'articles',
				primary: 'id',
				singleton: false,
				sortField: null,
				note: null,
				accountability: 'all',
				status: 'active',
				fields: {
					settings: {
						field: 'settings',
						defaultValue: { tags: ['a', { b: 'c' }] },
						nullable: true,
						generated: false,
						type: 'json',
						dbType: 'json',
						precision: null,
						scale: null,
						special: ['cast-json'],
						note: null,
						validation: { _and: [{ settings: { _in: ['a', 'b'] } }] },
						alias: false,
						searchable: true,
					},
				},
			},
		},
		relations: [
			{
				collection: 'articles',
				field: 'item',
				related_collection: null,
				schema: { table: 'articles', column: 'item', foreign_key_table: 'pages', foreign_key_column: 'id' },
				meta: { id: 1, many_collection: 'articles', one_allowed_collections: ['pages', 'posts'] },
			},
			{ collection: 'articles', field: 'author', related_collection: 'authors', schema: null, meta: null },
		],
	} as SchemaOverview);

	const schema = unfreezeSchema(frozen);

	expect(schema).toStrictEqual(cloneDeep(frozen));

	const expectNothingShared = (a: any, b: any) => {
		if (!isObject(a)) return;

		expect(a).not.toBe(b);

		for (const key of Object.keys(a)) expectNothingShared((a as any)[key], b[key]);
	};

	expectNothingShared(schema, frozen);
});
