import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import api from '@/services/api';
import styles from '@/styles/appStyles';
import { NewProduct, Product } from '@/types/product';
import { getApiErrorMessage } from './../utils/errorHelper';

const DEFAULT_IMAGE = 'https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_.jpg';

interface FlashMessage {
  text: string;
  type: 'success' | 'error';
}

export default function App() {
  // State Data & Status Jaringan (Langkah 2, 3 & 7)
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // State Pesan Flash Minimalis
  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // State Form Input & Mode Edit (Langkah 4 & 5)
  const [title, setTitle] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);

  // Tampilkan pesan flash minimalis selama 3 detik
  const showFlash = (text: string, type: 'success' | 'error' = 'success'): void => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setFlash({ text, type });
    flashTimer.current = setTimeout(() => {
      setFlash(null);
    }, 3000);
  };

  const resetForm = (): void => {
    setTitle('');
    setPrice('');
    setDescription('');
    setEditingId(null);
  };

  // 1. [GET] Ambil daftar 8 produk saat komponen dibuka (Langkah 3)
  const fetchProducts = async (signal?: AbortSignal): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Product[]>('/products', {
        params: { limit: 8 },
        signal,
      });
      setProducts(res.data);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      if (msg) {
        setError(msg);
        showFlash(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts(controller.signal);
    return () => {
      controller.abort();
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  // 2. [POST & PUT] Tambah produk baru atau simpan perubahan produk (Langkah 4 & 5)
  const handleSave = async (): Promise<void> => {
    const priceNum = Number(price);
    if (!title.trim() || !description.trim() || isNaN(priceNum) || priceNum <= 0) {
      showFlash('Mohon lengkapi nama, harga (>0), dan deskripsi produk.', 'error');
      return;
    }

    const currentProduct =
      editingId !== null ? products.find((p) => p.id === editingId) : undefined;

    setSubmitting(true);
    try {
      if (editingId !== null && currentProduct) {
        // --- MODE PUT (Langkah 5)
        const payload: NewProduct = {
          title: title.trim(),
          price: priceNum,
          description: description.trim(),
          category: currentProduct.category,
          image: currentProduct.image,
        };
        await api.put(`/products/${editingId}`, payload);
        setProducts((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, ...payload } : item
          )
        );
        resetForm();
        showFlash(`Perubahan pada produk #${editingId} berhasil disimpan.`);
      } else {
        // --- MODE POST (Langkah 4)
        const payload: NewProduct = {
          title: title.trim(),
          price: priceNum,
          description: description.trim(),
          category: 'electronics',
          image: DEFAULT_IMAGE,
        };
        const res = await api.post<{ id: number }>('/products', payload);
        const isDuplicateId = products.some((p) => p.id === res.data.id);
        const safeId = isDuplicateId ? Date.now() : res.data.id;
        setProducts((prev) => [{ ...payload, id: safeId }, ...prev]);
        resetForm();
        showFlash('Produk baru berhasil ditambahkan ke katalog.');
      }
    } catch (err) {
      const msg = getApiErrorMessage(err);
      if (msg) showFlash(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // 3. [MODE EDIT] Isi form dengan data produk saat tombol "Edit" ditekan (Langkah 5)
  const startEdit = (item: Product): void => {
    setEditingId(item.id);
    setTitle(item.title);
    setPrice(String(item.price));
    setDescription(item.description);
  };

  // 4. [DELETE] Hapus produk berdasarkan ID (Langkah 6)
  const handleDelete = async (id: number): Promise<void> => {
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      showFlash(`Produk #${id} berhasil dihapus dari katalog.`);
    } catch (err) {
      const msg = getApiErrorMessage(err);
      if (msg) showFlash(msg, 'error');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header Aplikasi */}
        <View style={styles.header}>
          <Text style={styles.heading}>Katalog Produk</Text>
          <Text style={styles.subheading}>
            {products.length} produk ditampilkan
          </Text>
        </View>

        {/* Banner Pesan Flash Minimalis */}
        {flash && (
          <View
            style={[
              styles.flashBar,
              flash.type === 'error' ? styles.flashError : styles.flashSuccess,
            ]}
          >
            <View
              style={[
                styles.flashDot,
                { backgroundColor: flash.type === 'error' ? '#EF4444' : '#10B981' },
              ]}
            />
            <Text
              style={[
                styles.flashText,
                { color: flash.type === 'error' ? '#991B1B' : '#065F46' },
              ]}
            >
              {flash.text}
            </Text>
            <TouchableOpacity onPress={() => setFlash(null)}>
              <Text
                style={[
                  styles.flashClose,
                  { color: flash.type === 'error' ? '#DC2626' : '#059669' },
                ]}
              >
                X
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Kartu Form Tambah / Edit Produk */}
        <View style={styles.form}>
          <View style={styles.formTitleRow}>
            <Text style={styles.formTitle}>
              {editingId !== null ? `Edit Produk #${editingId}` : 'Tambah Produk Baru'}
            </Text>
            {editingId !== null && (
              <View style={styles.modeBadge}>
                <Text style={styles.modeBadgeText}>Mode Edit</Text>
              </View>
            )}
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, styles.inputName]}
              placeholder="Nama produk..."
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.input, styles.inputPrice]}
              placeholder="Harga ($)"
              placeholderTextColor="#94A3B8"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />
          </View>

          <TextInput
            style={styles.input}
            placeholder="Deskripsi singkat produk..."
            placeholderTextColor="#94A3B8"
            value={description}
            onChangeText={setDescription}
          />

          <View style={styles.formBtnRow}>
            <TouchableOpacity
              style={[
                styles.btnPrimary,
                editingId !== null && styles.btnPrimaryEdit,
                submitting && styles.btnDisabled,
              ]}
              onPress={handleSave}
              disabled={submitting}
            >
              <Text style={styles.btnText}>
                {submitting
                  ? 'Menyimpan...'
                  : editingId !== null
                  ? 'Simpan Perubahan'
                  : 'Tambah Produk'}
              </Text>
            </TouchableOpacity>
            {editingId !== null && (
              <TouchableOpacity style={styles.btnCancel} onPress={resetForm}>
                <Text style={styles.btnCancelText}>Batal</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Indikator Loading */}
        {loading && (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#0F172A" />
            <Text style={styles.loaderText}>Memuat katalog produk...</Text>
          </View>
        )}

        {/* Kotak Pesan Error Jaringan + Tombol Coba Lagi */}
        {!loading && error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.btnRetry}
              onPress={() => fetchProducts()}
            >
              <Text style={styles.btnText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Daftar Produk (FlatList) */}
        {!loading && !error && (
          <FlatList
            data={products}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Belum ada produk</Text>
                <Text style={styles.emptySub}>
                  Data katalog masih kosong.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.card,
                  editingId === item.id && styles.cardActiveEdit,
                ]}
              >
                <View style={styles.thumbBox}>
                  <Image
                    source={{ uri: item.image }}
                    style={styles.thumb}
                    resizeMode="contain"
                  />
                </View>
                <View style={styles.info}>
                  <View>
                    <View style={styles.cardTopRow}>
                      <Text style={styles.categoryBadge}>{item.category}</Text>
                      <Text style={styles.cardPrice}>
                        ${item.price.toFixed(2)}
                      </Text>
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.cardBody} numberOfLines={2}>
                      {item.description}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.btnEdit}
                      onPress={() => startEdit(item)}
                    >
                      <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnDelete}
                      onPress={() => handleDelete(item.id)}
                    >
                      <Text style={styles.delText}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
