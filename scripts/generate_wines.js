import fs from 'fs';

const varieties = [
  'Cabernet Sauvignon','Merlot','Pinot Noir','Syrah','Zinfandel','Sangiovese','Malbec','Tempranillo','Chardonnay','Sauvignon Blanc','Riesling','Pinot Grigio','Gewurztraminer','Viognier','Moscato'
];

const regions = [
  'Bordeaux','Napa Valley','Tuscany','Rioja','Mendoza','Burgundy','Barossa Valley','Douro','Loire','Alsace','Piedmont','Veneto','Oregon','Marlborough','Central Otago'
];

const nodes = [];
const edges = [];
const N = 200;
for (let i = 1; i <= N; i++) {
  const id = 'w' + String(i).padStart(3, '0');
  const variety = varieties[(i - 1) % varieties.length];
  const region = regions[(i - 1) % regions.length];
  const vintage = 1980 + ((i * 7) % 45); // 1980-2024
  const rating = 70 + ((i * 13) % 31); // 70-100
  const price = Number((5 + ((i * 17) % 496) + ((i * 3) % 100) / 100).toFixed(2)); // 5-500
  const body = 1 + ((i * 3) % 10); // 1-10
  const sweetness = (i * 5) % 11; // 0-10
  const acidity = 1 + ((i * 11) % 10); // 1-10
  const tannin = 1 + ((i * 2) % 10); // 1-10
  const alcohol = 9 + ((i * 4) % 8); // 9-16

  nodes.push({
    id,
    label: `Wine ${i}`,
    attributes: {
      variety,
      region,
      vintage,
      rating,
      price,
      body,
      sweetness,
      acidity,
      tannin,
      alcohol
    }
  });

  // Chain edge to next (ensures connectivity)
  const next = i < N ? i + 1 : 1;
  edges.push({ source: id, target: 'w' + String(next).padStart(3, '0'), weight: 1 });

  // Additional deterministic edges to create clusters and shortcuts
  const t5 = ((i + 4) % N) + 1; // i+5
  const t11 = ((i + 10) % N) + 1; // i+11
  if (t5 !== i) edges.push({ source: id, target: 'w' + String(t5).padStart(3, '0'), weight: Number((0.5 + ((i % 5) / 10)).toFixed(2)) });
  if (t11 !== i) edges.push({ source: id, target: 'w' + String(t11).padStart(3, '0'), weight: Number((0.5 + ((i % 7) / 10)).toFixed(2)) });
}

const graph = { nodes, edges };

const outPath = 'examples/wines-200.json';
fs.mkdirSync('examples', { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(graph, null, 2), 'utf8');
console.log(`Wrote ${outPath} (${nodes.length} nodes, ${edges.length} edges)`);
