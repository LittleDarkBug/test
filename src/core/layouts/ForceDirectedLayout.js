export class ForceDirectedLayout {
  constructor(graph, options = {}) {
    this.graph = graph;
    this.options = {
      iterations: options.iterations || 100,
      attraction: options.attraction || 0.01,
      repulsion: options.repulsion || 50,
      damping: options.damping || 0.9,
      boundingBox: options.boundingBox || 100
    };
  }

  compute() {
    const positions = new Map();
    const velocities = new Map();

    this.graph.nodes.forEach(node => {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const r = Math.random() * 30;
      
      positions.set(node.id, {
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi)
      });
      
      velocities.set(node.id, { x: 0, y: 0, z: 0 });
    });

    for (let iter = 0; iter < this.options.iterations; iter++) {
      this.graph.nodes.forEach(node => {
        const force = { x: 0, y: 0, z: 0 };
        const pos1 = positions.get(node.id);

        this.graph.nodes.forEach(other => {
          if (node.id === other.id) return;
          
          const pos2 = positions.get(other.id);
          const dx = pos1.x - pos2.x;
          const dy = pos1.y - pos2.y;
          const dz = pos1.z - pos2.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.1;

          const repulsionForce = this.options.repulsion / (dist * dist);
          force.x += (dx / dist) * repulsionForce;
          force.y += (dy / dist) * repulsionForce;
          force.z += (dz / dist) * repulsionForce;
        });

        this.graph.edges.forEach(edge => {
          if (edge.source === node.id) {
            const pos2 = positions.get(edge.target);
            const dx = pos2.x - pos1.x;
            const dy = pos2.y - pos1.y;
            const dz = pos2.z - pos1.z;
            
            force.x += dx * this.options.attraction;
            force.y += dy * this.options.attraction;
            force.z += dz * this.options.attraction;
          }
          if (edge.target === node.id) {
            const pos2 = positions.get(edge.source);
            const dx = pos2.x - pos1.x;
            const dy = pos2.y - pos1.y;
            const dz = pos2.z - pos1.z;
            
            force.x += dx * this.options.attraction;
            force.y += dy * this.options.attraction;
            force.z += dz * this.options.attraction;
          }
        });

        const vel = velocities.get(node.id);
        vel.x = (vel.x + force.x) * this.options.damping;
        vel.y = (vel.y + force.y) * this.options.damping;
        vel.z = (vel.z + force.z) * this.options.damping;

        pos1.x += vel.x;
        pos1.y += vel.y;
        pos1.z += vel.z;

        const bound = this.options.boundingBox;
        pos1.x = Math.max(-bound, Math.min(bound, pos1.x));
        pos1.y = Math.max(-bound, Math.min(bound, pos1.y));
        pos1.z = Math.max(-bound, Math.min(bound, pos1.z));
      });
    }

    return positions;
  }
}
