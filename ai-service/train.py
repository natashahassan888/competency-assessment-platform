"""Run from ai-service. Select a classifier on validation data, then test once."""
import json, joblib, re
from sklearn.model_selection import GroupShuffleSplit
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import make_pipeline
from sklearn.metrics import classification_report, confusion_matrix, f1_score
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import MultinomialNB
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.neural_network import MLPClassifier

families = {'11':'Management','13':'Business and finance','15':'Computing and mathematics',
            '17':'Engineering and architecture','27':'Design, media and sport'}
# Keep one copy of each title and discard conflicting broad labels.
titles = {}
for line in open('data/titles.tsv', encoding='utf8'):
    code, title = line.strip().split('\t')
    key = ' '.join(re.findall(r'\w+', title.lower()))
    titles.setdefault(key, set()).add(code)
rows = [(name, sorted(codes)[0]) for name,codes in titles.items()
        if name and len({code[:2] for code in codes}) == 1]
X = [r[0] for r in rows]
y = [families[r[1][:2]] for r in rows]
groups = [r[1] for r in rows]

# An occupation's alternate names stay together to reduce leakage.
def split(indices, fraction):
    splitter = GroupShuffleSplit(n_splits=1, test_size=fraction, random_state=42)
    a,b = next(splitter.split(indices,groups=[groups[i] for i in indices]))
    return [indices[i] for i in a], [indices[i] for i in b]

def fit(model, indices):
    pipe = make_pipeline(TfidfVectorizer(ngram_range=(1,2),max_features=2500), model)
    return pipe.fit([X[i] for i in indices],[y[i] for i in indices])

dev,test = split(list(range(len(X))), .2)
train,val = split(dev,.2)
models = {'Logistic':LogisticRegression(max_iter=300),'Naive Bayes':MultinomialNB(),
          'Tree':DecisionTreeClassifier(max_depth=25,random_state=42),
          'Forest':RandomForestClassifier(n_estimators=60,random_state=42),
          'MLP':MLPClassifier(hidden_layer_sizes=(24,),early_stopping=False,max_iter=50,random_state=42)}
scores = {}
for label,model in models.items():
    pred = fit(model,train).predict([X[i] for i in val])
    scores[label] = round(f1_score([y[i] for i in val],pred,average='macro'),4)
winner = max(scores,key=scores.get)
best = fit(models[winner],dev)
truth = [y[i] for i in test]
pred = best.predict([X[i] for i in test])
report = dict(train=len(train),validation=len(val),test=len(test),winner=winner,scores=scores,
              labels=best.classes_.tolist(),matrix=confusion_matrix(truth,pred,labels=best.classes_).tolist(),
              metrics=classification_report(truth,pred,output_dict=True,zero_division=0))
joblib.dump(best,'family.joblib')
json.dump(report,open('metrics.json','w'),indent=2)
print(scores,winner,report['metrics']['macro avg'])
