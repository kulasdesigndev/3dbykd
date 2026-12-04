import {defineField, defineType} from 'sanity'

export const product = defineType({
  name: 'product',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: {source: 'name', maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'reference',
      to: [{type: 'category'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      type: 'number',
      description: 'Leave blank to display "Quote on request".',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'dimensions',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      type: 'text',
    }),
    defineField({
      name: 'images',
      type: 'array',
      of: [{type: 'image', options: {hotspot: true}}],
    }),
    defineField({
      name: 'model',
      type: 'file',
      options: {accept: '.stl,.3mf'},
    }),
    defineField({
      name: 'featured',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'bestSelling',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'orientation',
      type: 'array',
      of: [{type: 'number'}],
      validation: (rule) => rule.length(4),
    }),
    defineField({name: 'projectType', type: 'string'}),
    defineField({name: 'software', type: 'string'}),
    defineField({name: 'releaseYear', type: 'string'}),
    defineField({name: 'triangleCount', type: 'string'}),
    defineField({name: 'textureResolution', type: 'string'}),
    defineField({name: 'materialCount', type: 'string'}),
    defineField({name: 'fileFormats', type: 'string'}),
    defineField({name: 'designInspiration', type: 'text'}),
    defineField({name: 'creativeDirection', type: 'text'}),
    defineField({name: 'productionProcess', type: 'text'}),
    defineField({name: 'challenges', type: 'text'}),
    defineField({name: 'contribution', type: 'text'}),
  ],
  preview: {
    select: {title: 'name', subtitle: 'category.title', media: 'images.0'},
  },
})
