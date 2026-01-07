export class GraphLoader {
  static async loadFromFile(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      return GraphLoader.validateAndNormalize(data);
    } catch (error) {
      throw new Error(`Échec du chargement: ${error.message}`);
    }
  }

  static loadFromData(data) {
    return GraphLoader.validateAndNormalize(data);
  }

  static validateAndNormalize(data) {
    if (!data.nodes || !Array.isArray(data.nodes)) {
      throw new Error('Format invalide: propriété "nodes" requise');
    }

    const normalizedNodes = data.nodes.map((node, index) => ({
      id: node.id !== undefined ? node.id : `node_${index}`,
      label: node.label || node.name || `Noeud ${index}`,
      attributes: node.attributes || {},
      ...node
    }));

    const normalizedEdges = (data.edges || []).map((edge, index) => ({
      id: edge.id || `edge_${index}`,
      source: edge.source,
      target: edge.target,
      weight: edge.weight !== undefined ? edge.weight : 1,
      ...edge
    }));

    return {
      nodes: normalizedNodes,
      edges: normalizedEdges,
      metadata: data.metadata || {}
    };
  }
}
