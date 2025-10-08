// lib/measurement-units.ts

export interface MeasurementUnit {
  id: string;
  name: string;
  displayName: string;
  categoryType: string;
  conversionFactor: string;
  isActive: boolean;
  displayOrder: number;
}

export interface MeasurementUnitsByCategory {
  [category: string]: MeasurementUnit[];
}

export const MEASUREMENT_UNITS: MeasurementUnit[] = [
  // Millet category
  { id: '4c4259c2-1a87-4a8b-bd85-e1e7f9e5a06b', name: 'paint', displayName: '1 Paint', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '0b23044d-b438-4a5d-9ed2-5dba9705dc75', name: '2paint', displayName: '2 Paints', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'fdd1027f-09e9-421e-ac51-95b170754d95', name: '3paint', displayName: '3 Paints', categoryType: 'millet', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Egg category
  { id: 'f3ff8fa9-3f74-4548-b6fc-8eeab38e4138', name: 'piece', displayName: 'Piece', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '1c529ac7-2b8b-45de-b8a1-59a000f00d59', name: 'half_crate', displayName: 'Half Crate', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '27b27c83-8277-4477-9baa-2c0f653059ba', name: 'full_crate', displayName: 'Full Crate', categoryType: 'egg', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Poultry/Fish category
  { id: 'bea29877-bbeb-4229-aa17-d35984603213', name: 'half_carton', displayName: 'Half Carton', categoryType: 'poultry_fish', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '2cdee469-fc47-42c6-b994-9805aa840383', name: 'full_carton', displayName: 'Full Carton', categoryType: 'poultry_fish', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  
  // Yam category
  { id: 'fa479854-450a-4ed9-8ac0-782346590dc8', name: 'tuber', displayName: '1 Tuber', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '8993c153-8d31-4138-a800-b06afde9e3f6', name: '2tuber', displayName: '2 Tubers', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '52e3c589-7711-4a97-a2e3-a18ab4b7763c', name: '3tuber', displayName: '3 Tubers', categoryType: 'yam', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Grains category
  { id: '5f816bce-1bb0-4923-8a51-9eb8ed21b62f', name: 'paint', displayName: '1 Paint', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: 'a6ad8a5f-d6bc-46ad-b7d8-67296efbbe98', name: '2paint', displayName: '2 Paints', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'db73891c-711a-49d6-b367-b52a6acc6a63', name: '3paint', displayName: '3 Paints', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  { id: 'a491f1af-deef-4767-a710-58dc55219e8c', name: 'half_bag', displayName: 'Half Bag', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 4 },
  { id: '576894b7-c374-44ed-a9c9-4af8f20dd186', name: 'full_bag', displayName: 'Full Bag', categoryType: 'grains', conversionFactor: '1.00', isActive: true, displayOrder: 5 },
  
  // Vegetable category
  { id: 'a11a04e5-92bc-43f4-8907-c7e27a83a357', name: 'bunch', displayName: '1 Bunch', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: '91aa9c35-553e-4bd3-899f-9d47a1f85a2a', name: '2bunch', displayName: '2 Bunches', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: '60411851-c5ca-4a5c-84d1-a1bee9d7270f', name: '3bunch', displayName: '3 Bunches', categoryType: 'vegetable', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  
  // Canned category
  { id: 'eb4b7c7a-c5e9-41d5-91bc-751e86489f86', name: '250ml', displayName: '250ml', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
  { id: 'f68b8bc4-93cc-4cbd-9aed-c69caf209f40', name: '500ml', displayName: '500ml', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 2 },
  { id: 'e7fd36ed-ce56-4514-b4dd-b64c6e9d0532', name: '1l', displayName: '1 Liter', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 3 },
  { id: '9c9ef58c-e9f2-41fe-a6fd-92338c31fc71', name: '2l', displayName: '2 Liters', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 4 },
  { id: '59276402-5757-4f4c-9aa4-985405d0dcf5', name: '5l', displayName: '5 Liters', categoryType: 'canned', conversionFactor: '1.00', isActive: true, displayOrder: 5 },
  
  // Fruit category
  { id: 'c7b8d26a-b3ce-48d5-ae14-f934c1d2da24', name: 'price_only', displayName: 'Price', categoryType: 'fruit', conversionFactor: '1.00', isActive: true, displayOrder: 1 },
];

// Utility functions
export const getMeasurementUnitsByCategory = (): MeasurementUnitsByCategory => {
  return MEASUREMENT_UNITS.reduce((acc, unit) => {
    if (!acc[unit.categoryType]) {
      acc[unit.categoryType] = [];
    }
    acc[unit.categoryType].push(unit);
    return acc;
  }, {} as MeasurementUnitsByCategory);
};

export const getMeasurementUnitById = (id: string): MeasurementUnit | undefined => {
  return MEASUREMENT_UNITS.find(unit => unit.id === id);
};

export const getMeasurementUnitsByProductCategory = (categoryType: string): MeasurementUnit[] => {
  return MEASUREMENT_UNITS
    .filter(unit => unit.categoryType === categoryType && unit.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
};

export const getCategoryTypeFromCategoryId = (categories: Array<{id: string; category_type?: string}>, categoryId: string): string => {
  const category = categories.find(cat => cat.id === categoryId);
  return category?.category_type || 'grains'; // default to grains if not found
};