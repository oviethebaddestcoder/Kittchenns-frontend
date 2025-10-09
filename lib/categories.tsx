export interface Category {
  id: string;
  name: string;
  slug: string;
  category_type: string;
  productCount?: number;
}

// Real categories from your database with proper category_type mapping
export const CATEGORIES: Category[] = [
  {
    id: "1d3b7192-9ab8-45ec-a537-02b81bb553b2",
    name: "Grains",
    slug: "grains",
    category_type: "grains", // Maps to grains measurement units
  },
  {
    id: "5866fca2-ea4b-4768-98ce-4478b519898f",
    name: "Tubers",
    slug: "tubers",
    category_type: "yam", // Maps to yam measurement units
  },
  {
    id: "62f0349f-b7a8-47e2-9178-e8240b633c63",
    name: "Fruits",
    slug: "fruits",
    category_type: "fruit", // Maps to fruit measurement units
  },
  {
    id: "6c3d7ab6-af32-476d-a56d-1e886e815187",
    name: "Spices",
    slug: "spices",
    category_type: "spices", // Maps to spices measurement units
  },
  {
    id: "92fd5026-6b71-4ec4-a74f-65860dce1ca3",
    name: "Pasta",
    slug: "pasta",
    category_type: "pasta", // Maps to pasta measurement units
  },
  {
    id: "bad05684-d50c-4b95-93fe-eb1427825c5e",
    name: "Proteins",
    slug: "proteins",
    category_type: "poultry_fish", // Maps to poultry_fish measurement units
  },
  {
    id: "efbd58d3-db2e-45d3-9bcb-fc82cb44f6fc",
    name: "Vegetables",
    slug: "vegetables",
    category_type: "vegetable", // Maps to vegetable measurement units
  },
  {
    id: "f96d50c6-3af4-4148-8353-7999d23687ce",
    name: "Oils",
    slug: "oils",
    category_type: "canned", // Maps to canned measurement units
  },
];

// Helper function to get category by ID
export const getCategoryById = (id: string): Category | undefined => {
  return CATEGORIES.find(cat => cat.id === id);
};

// Helper function to get category by slug
export const getCategoryBySlug = (slug: string): Category | undefined => {
  return CATEGORIES.find(cat => cat.slug === slug);
};

// Helper function to get category by category_type
export const getCategoryByType = (categoryType: string): Category | undefined => {
  return CATEGORIES.find(cat => cat.category_type === categoryType);
};