import { createClient } from "@sanity/client";

const clientConfig = {
  projectId: "1modjogp",
  dataset: "production",
  apiVersion: "2026-12-04",
};

export const sanityClient = createClient({
  ...clientConfig,
  useCdn: true,
});

export const sanityAdminClient = createClient({
  ...clientConfig,
  useCdn: false,
  withCredentials: true,
});
