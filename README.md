# Akşam Sofrası

Aile için akşam yemeği planlama uygulaması: 111 tarif, haftalık/aylık plan, paket önerisi (çorba, ana yemek, yanında, salata, tatlı), kiler takibi, eksik listesi ve kalori hesabı.

- Uygulama: https://huseyinbulunmaz-pixel.github.io/aksam-sofrasi/
- iPhone'da Safari ile açıp **Paylaş > Ana Ekrana Ekle** ile uygulama gibi kullanılır.
- Veriler Firebase (Firestore) üzerinde, aile "ev" hesabında ortak tutulur.

## Dosyalar
- `index.html`, `app.js`: uygulama
- `data/tarifler.json`, `data/malzeme.json`: tarifler ve besin değerleri (USDA FoodData Central referans değerlerine dayalı yaklaşık değerler)
- `firestore.rules`: veritabanı güvenlik kuralları (Firebase konsolunda Firestore > Kurallar'a yapıştırılır)
- `.github/workflows/pages.yml`: `main` dalına her gönderimde GitHub Pages'e yayın
