/* Runs the trained models in the browser.
 * The numbers come from docs/model.js, which the notebook exports.
 * Each predictor takes [sepalLength, sepalWidth, petalLength, petalWidth]
 * and returns probabilities in species order [Setosa, Versicolor, Virginica].
 */
(function () {
  const M = window.IRIS_MODEL;

  // Decision tree: start at the root and follow the yes/no questions to a leaf.
  function treePath(tree, x) {
    const path = [];
    let node = 0;
    while (tree.left[node] !== -1) {
      const f = tree.feature[node];
      // scikit-learn compares in 32-bit floats; Math.fround does the same.
      const goLeft = Math.fround(x[f]) <= tree.threshold[node];
      path.push({ feature: f, threshold: tree.threshold[node], value: x[f], yes: goLeft });
      node = goLeft ? tree.left[node] : tree.right[node];
    }
    return { path, proba: tree.proba[node] };
  }

  const scale = (x, m) => x.map((v, i) => (v - m.mean[i]) / m.scale[i]);

  const predictors = {
    decision_tree(x) {
      return treePath(M.models.decision_tree.tree, x).proba;
    },

    // Random forest: average the answers of all its trees.
    random_forest(x) {
      const trees = M.models.random_forest.trees;
      const sum = [0, 0, 0];
      for (const t of trees) treePath(t, x).proba.forEach((p, i) => (sum[i] += p));
      return sum.map((s) => s / trees.length);
    },

    // KNN: find the k closest training flowers (after scaling) and count votes.
    knn(x) {
      const m = M.models.knn;
      const q = scale(x, m);
      const dists = m.X.map((row, i) => {
        const r = scale(row, m);
        return { d: Math.hypot(...r.map((v, j) => v - q[j])), y: m.y[i] };
      });
      dists.sort((a, b) => a.d - b.d);
      const votes = [0, 0, 0];
      dists.slice(0, m.k).forEach((n) => votes[n.y]++);
      return votes.map((v) => v / m.k);
    },

    // Logistic regression: weighted sum per species, then softmax turns scores into probabilities.
    logistic_regression(x) {
      const m = M.models.logistic_regression;
      const q = scale(x, m);
      const z = m.coef.map((w, c) => w.reduce((s, wi, i) => s + wi * q[i], m.intercept[c]));
      const max = Math.max(...z);
      const e = z.map((v) => Math.exp(v - max));
      const total = e.reduce((a, b) => a + b, 0);
      return e.map((v) => v / total);
    },
  };

  window.IrisML = {
    predict(modelKey, x) {
      return predictors[modelKey](x);
    },
    explainTree(x) {
      return treePath(M.models.decision_tree.tree, x).path;
    },
  };
})();
