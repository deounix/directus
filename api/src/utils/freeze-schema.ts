import type { CollectionOverview, SchemaOverview } from '@directus/types';
import { cloneDeep, isObject } from 'lodash-es';

export function freezeSchema(schema: SchemaOverview): Readonly<SchemaOverview> {
	// freeze collections
	for (const collectionName of Object.keys(schema.collections)) {
		if (!schema.collections[collectionName]) continue;

		for (const fieldName of Object.keys(schema.collections[collectionName].fields)) {
			Object.freeze(schema.collections[collectionName].fields[fieldName]);
		}

		Object.freeze(schema.collections[collectionName]);
	}

	Object.freeze(schema.collections);

	// freeze relations
	for (const relation of schema.relations) {
		if (relation.schema) Object.freeze(relation.schema);
		if (relation.meta) Object.freeze(relation.meta);

		Object.freeze(relation);
	}

	Object.freeze(schema.relations);

	return Object.freeze(schema);
}

export function unfreezeSchema(schema: Readonly<SchemaOverview>): SchemaOverview {
	if (Object.isFrozen(schema)) {
		return copySchema(schema);
	} else {
		return schema;
	}
}

/** Runs on every request, so it copies the known shape instead of using the much slower `cloneDeep` for everything */
function copySchema(schema: Readonly<SchemaOverview>): SchemaOverview {
	const collections: SchemaOverview['collections'] = {};

	for (const [collectionName, collection] of Object.entries(schema.collections)) {
		const fields: CollectionOverview['fields'] = {};

		for (const [fieldName, field] of Object.entries(collection.fields)) {
			fields[fieldName] = {
				...field,
				defaultValue: isObject(field.defaultValue) ? cloneDeep(field.defaultValue) : field.defaultValue,
				special: [...field.special],
				validation: field.validation && cloneDeep(field.validation),
			};
		}

		collections[collectionName] = { ...collection, fields };
	}

	const relations = schema.relations.map((relation) => ({
		...relation,
		schema: relation.schema && { ...relation.schema },
		meta: relation.meta && {
			...relation.meta,
			one_allowed_collections: relation.meta.one_allowed_collections && [...relation.meta.one_allowed_collections],
		},
	}));

	return { ...schema, collections, relations };
}
