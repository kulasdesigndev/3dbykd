import {createClient} from '@sanity/client'

export const sanityClient = createClient({
  projectId: '1modjogp',
  dataset: 'production',
  apiVersion: '2026-12-04',
  useCdn: true,
})
