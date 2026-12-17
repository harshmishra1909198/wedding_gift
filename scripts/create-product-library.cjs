// Local generic product illustrations, rendered from the existing Lucide icon library.
const fs = require('node:fs/promises');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const sharp = require('sharp');
const products = [['microwave','Microwave'],['refrigerator','Refrigerator'],['television','Tv'],['speaker','Speaker'],['sofa','Sofa'],['lamp','Lamp'],['coffee-set','Coffee'],['cooking-pot','CookingPot'],['dinner-set','Utensils'],['headphones','Headphones'],['camera','Camera'],['luggage','Luggage']];
(async () => {
 const icons = await import('../node_modules/lucide-react/dist/esm/lucide-react.js');
 await fs.mkdir('public/product-images', { recursive: true });
 for (const [id, icon] of products) {
  const drawing = renderToStaticMarkup(React.createElement(icons[icon], { size: 140, strokeWidth: 1.2, color: '#7a1c33' }));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#faf7f2"/><circle cx="200" cy="140" r="105" fill="#f1e8d9"/><ellipse cx="200" cy="237" rx="75" ry="9" fill="#e0d1ba"/><g transform="translate(130 67)">${drawing}</g></svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(`public/product-images/${id}.webp`);
 }
 console.log(`Generated ${products.length} product illustrations.`);
})();
