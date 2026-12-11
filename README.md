# 🌸 Iris Flower Classification

Predict the species of an iris flower (**Setosa**, **Versicolor** or **Virginica**) from four measurements: sepal length, sepal width, petal length and petal width.

The project has two parts:

| Part | Where | What it is |
|---|---|---|
| **Data Science & ML** | `Iris Flower Classification.ipynb` | Explore the data, train and evaluate models, compare algorithms, find the most important features |
| **Showcase website** | `docs/` | An interactive page: move the sliders and the trained models predict the species live in your browser |

## Project structure

```
├── Iris Flower Classification.ipynb   # All the data science & machine learning
├── iris.data.csv                      # The dataset (150 flowers)
├── requirements.txt                   # Libraries for the notebook
└── docs/                              # The website (plain HTML/CSS/JS, no server)
    ├── index.html
    ├── style.css
    ├── app.js        # Sliders, charts, tables
    ├── ml.js         # Runs the trained models in the browser
    └── model.js      # The trained models, exported by the notebook
```

## Part 1: The notebook (Data Science & ML)

1. **Load & explore**: dataset info, statistics, class balance, pairplot
2. **Train a Decision Tree** on 80% of the data and test it on the other 20%
3. **Evaluate**: accuracy, classification report, confusion matrix, tree diagram
4. **Compare 4 models**: Decision Tree, K-Nearest Neighbors, Logistic Regression, Random Forest
5. **Feature importance**: which measurements matter most
6. **Export** the trained models to `docs/model.js` for the website

To run it:
```bash
pip install -r requirements.txt
jupyter notebook "Iris Flower Classification.ipynb"
```

### Results

| Model | Test accuracy | 5-fold cross-validation |
|---|---|---|
| Decision Tree | 93.3% | 95.3% |
| K-Nearest Neighbors | 93.3% | 96.0% |
| Logistic Regression | 93.3% | 96.0% |
| Random Forest | 93.3% | 96.7% |

**Key findings**
- **Petal length and petal width** are by far the most useful measurements.
- **Setosa** is always classified correctly, because its petals are much smaller.
- The few mistakes are between **Versicolor and Virginica**, whose sizes overlap.

## Part 2: The website (showcase)

**To open it, double-click `docs/index.html`.** Nothing needs to be installed.

The page has four sections:
- **Predict**: sliders for the 4 measurements, a choice of model, a live flower drawing, confidence per species, the Decision Tree's reasoning, and the most similar real flowers
- **Explore**: an interactive scatter plot of all 150 flowers, with your flower shown as a ★
- **Compare models**: accuracy table, confusion matrix and feature importance
- **How it works**: the ML pipeline in plain English, plus a glossary

The website contains no Python. The notebook's last section saves what the models learned
(tree splits, weights, training points) into `docs/model.js`, and `docs/ml.js` uses those numbers
to make predictions. The results are identical to scikit-learn's.

## Put it online for free (GitHub Pages)

1. Push this project to a GitHub repository.
2. On GitHub, open the repo and go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**. Pick branch `main` and folder **`/docs`**, then click **Save**.
4. After about a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

If you retrain the models, re-run the notebook and push again. The website updates automatically.

## Tech used
Python · pandas · scikit-learn · matplotlib · seaborn · Jupyter · HTML · CSS · JavaScript · Chart.js

Dataset: [UCI Machine Learning Repository: Iris](https://archive.ics.uci.edu/dataset/53/iris)
