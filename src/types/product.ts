export interface Rating {
  rate: number;
  count: number;
}

export interface Product {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating?: Rating; // Opsional: produk baru dari klien belum memiliki rating
}

// Data payload saat menambah/mengubah produk (id & rating dikelola oleh server)
export type NewProduct = Omit<Product, 'id' | 'rating'>;