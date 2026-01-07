export class CubeLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      size: options.size || 60
    };
  }

  compute() {
    const positions = new Map();
    const nodesPerFace = Math.ceil(this.graph.nodes.length / 6);
    const gridSize = Math.ceil(Math.sqrt(nodesPerFace));
    const spacing = this.options.size / gridSize;
    const half = this.options.size / 2;

    this.graph.nodes.forEach((node, index) => {
      const face = Math.floor(index / nodesPerFace);
      const posInFace = index % nodesPerFace;
      const row = Math.floor(posInFace / gridSize);
      const col = posInFace % gridSize;

      const u = (col * spacing) - half + spacing / 2;
      const v = (row * spacing) - half + spacing / 2;

      let x, y, z;

      switch(face) {
        case 0: x = half; y = u; z = v; break;
        case 1: x = -half; y = u; z = v; break;
        case 2: x = u; y = half; z = v; break;
        case 3: x = u; y = -half; z = v; break;
        case 4: x = u; y = v; z = half; break;
        default: x = u; y = v; z = -half; break;
      }

      positions.set(node.id, { x, y, z });
    });

    return positions;
  }
}
