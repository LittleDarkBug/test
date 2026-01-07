import { MainMenu } from '../ui/MainMenu.js';
import { GraphVisualizer } from '../rendering/GraphVisualizer.js';

export class Application {
  constructor() {
    this.currentView = null;
    this.mainMenu = null;
    this.visualizer = null;
  }

  initialize() {
    this.showMainMenu();
  }

  async showMainMenu() {
    if (this.visualizer) {
      await this.visualizer.dispose();
      this.visualizer = null;
    }

    this.mainMenu = new MainMenu({
      onLoadGraph: (graphData) => this.loadGraph(graphData),
      onLoadFromFile: () => this.openFileDialog()
    });

    this.mainMenu.show();
  }

  openFileDialog() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (file) {
        try {
          const text = await file.text();
          const graphData = JSON.parse(text);
          this.loadGraph(graphData);
        } catch (error) {
          console.error('Erreur lors du chargement du fichier:', error);
          alert('Erreur: fichier JSON invalide');
        }
      }
    };
    
    input.click();
  }

  loadGraph(graphData) {
    if (this.mainMenu) {
      this.mainMenu.hide();
      this.mainMenu = null;
    }

    this.visualizer = new GraphVisualizer(graphData);
    this.visualizer.initialize();
    this.visualizer.onBack = () => this.showMainMenu();
  }
}
