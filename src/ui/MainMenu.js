export class MainMenu {
  constructor(options = {}) {
    this.onLoadGraph = options.onLoadGraph;
    this.onLoadFromFile = options.onLoadFromFile;
    this.container = null;
  }

  show() {
    this.container = document.createElement('div');
    this.container.id = 'main-menu';
    this.container.className = 'fixed inset-0 flex items-center justify-center p-4';
    
    this.container.innerHTML = `
      <div class="glass rounded-3xl p-10 max-w-3xl w-full transform transition-all" style="animation: fadeIn 0.5s ease-out;">
        <div class="text-center mb-10">
          <div class="inline-block mb-4">
            <div class="w-16 h-16 mx-auto bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
              </svg>
            </div>
          </div>
          <h1 class="text-5xl font-bold text-white mb-3 tracking-tight">
            Graph VR
          </h1>
          <p class="text-white/70 text-lg font-light">
            Visualisation immersive de graphes en réalité virtuelle
          </p>
        </div>
        
        <div class="space-y-4 mb-8">
          <button id="btn-load-file" class="btn-glass w-full text-base py-4 flex items-center justify-center gap-3">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
            </svg>
            Charger un fichier JSON
          </button>
          
          <button id="btn-load-sample" class="btn-glass w-full text-base py-4 flex items-center justify-center gap-3">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
            Charger un exemple
          </button>
        </div>
        
        <div class="glass-dark rounded-2xl p-6">
          <h3 class="text-white/90 font-semibold mb-4 text-sm uppercase tracking-wider">Fonctionnalités</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                </svg>
              </div>
              <div>
                <div class="text-white/90 text-sm font-medium">Visualisation 3D</div>
                <div class="text-white/50 text-xs mt-0.5">Rendu temps réel</div>
              </div>
            </div>
            
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
              </div>
              <div>
                <div class="text-white/90 text-sm font-medium">Support VR</div>
                <div class="text-white/50 text-xs mt-0.5">Quest Link, SteamVR</div>
              </div>
            </div>
            
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                </svg>
              </div>
              <div>
                <div class="text-white/90 text-sm font-medium">Navigation libre</div>
                <div class="text-white/50 text-xs mt-0.5">Téléportation & locomotion</div>
              </div>
            </div>
            
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <svg class="w-4 h-4 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"/>
                </svg>
              </div>
              <div>
                <div class="text-white/90 text-sm font-medium">Interactions</div>
                <div class="text-white/50 text-xs mt-0.5">Sélection & exploration</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <style>
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      </style>
    `;

    document.getElementById('app').appendChild(this.container);

    document.getElementById('btn-load-file').addEventListener('click', () => {
      this.onLoadFromFile?.();
    });

    document.getElementById('btn-load-sample').addEventListener('click', () => {
      this.onLoadGraph?.(this.getSampleGraph());
    });
  }

  hide() {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }

  getSampleGraph() {
    return {
      metadata: {
        name: "Graphe d'exemple",
        description: "Structure de test pour démonstration"
      },
      nodes: [
        { id: 'A', label: 'Alpha', attributes: { type: 'central' } },
        { id: 'B', label: 'Beta', attributes: { type: 'périphérique' } },
        { id: 'C', label: 'Gamma', attributes: { type: 'périphérique' } },
        { id: 'D', label: 'Delta', attributes: { type: 'intermédiaire' } },
        { id: 'E', label: 'Epsilon', attributes: { type: 'périphérique' } },
        { id: 'F', label: 'Zeta', attributes: { type: 'central' } },
        { id: 'G', label: 'Eta', attributes: { type: 'périphérique' } },
        { id: 'H', label: 'Theta', attributes: { type: 'intermédiaire' } }
      ],
      edges: [
        { source: 'A', target: 'B', weight: 1 },
        { source: 'A', target: 'C', weight: 2 },
        { source: 'A', target: 'D', weight: 1 },
        { source: 'B', target: 'E', weight: 1 },
        { source: 'C', target: 'F', weight: 3 },
        { source: 'D', target: 'F', weight: 2 },
        { source: 'F', target: 'G', weight: 1 },
        { source: 'F', target: 'H', weight: 1 },
        { source: 'G', target: 'H', weight: 1 }
      ]
    };
  }
}
