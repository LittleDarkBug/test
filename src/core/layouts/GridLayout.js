export class GridLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      spacing: options.spacing || 15,
      columns: options.columns || Math.ceil(Math.sqrt(this.graph.nodes.length))
    };
  }

  compute() {
    const positions = new Map();
    const cols = this.options.columns;

    this.graph.nodes.forEach((node, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      
      positions.set(node.id, {
        x: col * this.options.spacing - (cols * this.options.spacing) / 2,
        y: 0,
        z: row * this.options.spacing - (Math.ceil(this.graph.nodes.length / cols) * this.options.spacing) / 2
      });
    });

    return positions;
  }
}
