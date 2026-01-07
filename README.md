# Visualisation de Graphes 3D - VR

Plateforme immersive professionnelle de visualisation de graphes mathématiques en environnement 3D avec support VR.

## Architecture

### Couche Core
- `Graph.js` : Modèle de données du graphe
- `GraphLoader.js` : Chargement et validation des données
- `ForceDirectedLayout.js` : Algorithme de positionnement des noeuds

### Couche Rendering
- `GraphVisualizer.js` : Moteur de rendu 3D avec Babylon.js
- Affichage des noeuds et arêtes
- Gestion de la caméra et éclairage

### Couche Immersive
- `VRController.js` : Gestion WebXR et contrôleurs VR
- `NodeInteraction.js` : Sélection et interaction avec les noeuds
- Support Meta Quest Link et SteamVR

### Interface Utilisateur
- Menu principal avec glassmorphisme
- Sélection de fichiers JSON
- Graphe d'exemple intégré

## Installation

```powershell
npm install
```

### Backend Python (optionnel)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python api.py
```

## Utilisation

```powershell
npm run dev
```

L'application démarre sur http://localhost:3000

### Mode Desktop
1. Charger un fichier JSON ou utiliser l'exemple
2. Navigation : clic + glisser pour pivoter, molette pour zoom
3. Cliquer sur un noeud pour afficher ses informations

### Mode VR
1. Connecter le casque VR (Meta Quest Link ou SteamVR)
2. Cliquer sur "Mode VR"
3. Utiliser les contrôleurs pour pointer et sélectionner les noeuds

## Format de données

```json
{
  "metadata": {
    "name": "Nom du graphe",
    "description": "Description"
  },
  "nodes": [
    {
      "id": "A",
      "label": "Noeud A",
      "attributes": {
        "type": "central"
      }
    }
  ],
  "edges": [
    {
      "source": "A",
      "target": "B",
      "weight": 1
    }
  ]
}
```

## Technologies

- Babylon.js 8 : Moteur 3D et WebXR
- Vite : Build et développement
- Tailwind CSS : Styles et glassmorphisme
- Python Flask : Backend analytique (optionnel)
- NetworkX : Analyse de graphes (optionnel)

## Compatibilité VR

- Meta Quest 2/3/Pro via Quest Link
- SteamVR (Valve Index, HTC Vive, etc.)
- Tout casque compatible WebXR
