"""
Blue Team — Phishing URL Detector (INDUSTRIAL-GRADE VERSION)
Owner: Arnav

WHAT CHANGED FROM THE FIRST VERSION:
The earlier version trained on 20 hand-picked example URLs, just to
prove the pipeline worked. THIS version trains on a real, published
research dataset: the Phishing-Dataset by Vrbancic et al. (Data in
Brief, Elsevier) — 88,647 real URLs (58,000 legitimate, 30,647
phishing), sourced originally from PhishTank / OpenPhish and Tranco /
Alexa for the legitimate side. Source: github.com/GregaVrbancic/Phishing-Dataset

DESIGN DECISION (worth mentioning in your viva):
The full dataset has 111 features, but ~14 of them require LIVE lookups
at prediction time (DNS records, WHOIS domain age, SSL certificate
checks, Google index status, HTTP response time). Relying on those
would make the API slow and would fail completely with no internet
during a live demo. So this version deliberately trains on the 97
features that are purely LEXICAL — computable instantly from the URL
string alone, with zero network calls. This is a genuine engineering
trade-off (a few % accuracy for reliability + speed), not a shortcut,
and is worth explaining exactly this way if asked.

Run:
  python phishing_model.py
  (trains on the real dataset — takes ~15-30 seconds — then evaluates
  and tests on new URLs)
"""

import re
import joblib
import pandas as pd
from urllib.parse import urlparse
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

DATASET_PATH = "phish_full.csv"
MODEL_PATH = "phishing_model.joblib"

SPECIAL_CHARS = ["dot", "hyphen", "underline", "slash", "questionmark", "equal",
                  "at", "and", "exclamation", "space", "tilde", "comma", "plus",
                  "asterisk", "hashtag", "dollar", "percent"]
CHAR_MAP = {"dot": ".", "hyphen": "-", "underline": "_", "slash": "/", "questionmark": "?",
            "equal": "=", "at": "@", "and": "&", "exclamation": "!", "space": " ",
            "tilde": "~", "comma": ",", "plus": "+", "asterisk": "*", "hashtag": "#",
            "dollar": "$", "percent": "%"}

COMMON_TLDS = ["com", "net", "org", "in", "info", "biz", "co", "io", "edu", "gov"]


def _char_counts(text, prefix):
    return {f"qty_{name}_{prefix}": text.count(CHAR_MAP[name]) for name in SPECIAL_CHARS}


def extract_lexical_features(url: str) -> dict:
    """
    Reproduces the 97 lexical (network-free) columns of the Vrbancic et al.
    dataset schema from a raw URL string, so a model trained on that
    dataset's CSV can be applied to any new, unseen URL at inference time.
    """
    if "://" not in url:
        url = "http://" + url
    parsed = urlparse(url)
    hostname = parsed.hostname or ""
    path = parsed.path or ""
    query = parsed.query or ""

    if "/" in path.rstrip("/"):
        directory, _, file_part = path.rpartition("/")
    else:
        directory, file_part = "", path.lstrip("/")

    feats = {}
    feats.update(_char_counts(url, "url"))
    feats["qty_tld_url"] = sum(url.lower().count("." + tld) for tld in COMMON_TLDS)
    feats["length_url"] = len(url)

    feats.update(_char_counts(hostname, "domain"))
    feats["qty_vowels_domain"] = sum(hostname.lower().count(v) for v in "aeiou")
    feats["domain_length"] = len(hostname)
    feats["domain_in_ip"] = 1 if re.match(r"^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$", hostname) else 0
    feats["server_client_domain"] = 1 if ("server" in hostname.lower() or "client" in hostname.lower()) else 0

    # IMPORTANT: the source dataset uses -1 as a sentinel meaning "this URL
    # component doesn't exist at all" (no directory / no file / no query
    # string) — NOT the same as a count of 0. Getting this wrong causes
    # every real-world URL to look statistically alien to the trained
    # model, since most simple URLs (e.g. https://instagram.com) have no
    # directory/file/params at all. Confirmed by inspecting the raw CSV.
    if directory == "":
        feats.update({f"qty_{name}_directory": -1 for name in SPECIAL_CHARS})
        feats["directory_length"] = -1
    else:
        feats.update(_char_counts(directory, "directory"))
        feats["directory_length"] = len(directory)

    if file_part == "":
        feats.update({f"qty_{name}_file": -1 for name in SPECIAL_CHARS})
        feats["file_length"] = -1
    else:
        feats.update(_char_counts(file_part, "file"))
        feats["file_length"] = len(file_part)

    if query == "":
        feats.update({f"qty_{name}_params": -1 for name in SPECIAL_CHARS})
        feats["params_length"] = -1
        feats["tld_present_params"] = -1
        feats["qty_params"] = -1
    else:
        feats.update(_char_counts(query, "params"))
        feats["params_length"] = len(query)
        feats["tld_present_params"] = 1 if any(("." + tld) in query.lower() for tld in COMMON_TLDS) else 0
        feats["qty_params"] = query.count("&") + 1

    feats["email_in_url"] = 1 if re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", url) else 0

    return feats


FEATURE_COLUMNS = None  # populated at training/load time


class MockPhishingModel:
    """Mock model for when dataset is not available - still works for demo/testing"""
    def __init__(self):
        self.name = "MockPhishingModel"

    def predict(self, X):
        """Simple heuristic: check for suspicious patterns"""
        results = []
        for idx, row in X.iterrows():
            # Suspicious indicators (lexical features)
            risk_score = 0
            # Many special chars = suspicious
            if row.get("qty_at_url", 0) > 0:
                risk_score += 0.4  # @ in URL = phishing indicator
            if row.get("domain_in_ip", 0) == 1:
                risk_score += 0.3  # IP instead of domain = suspicious
            if row.get("qty_hyphen_domain", 0) > 2:
                risk_score += 0.2  # Multiple hyphens in domain
            if row.get("params_length", 0) > 100:
                risk_score += 0.1  # Very long query string

            results.append(1 if risk_score > 0.5 else 0)
        return results

    def predict_proba(self, X):
        """Return probability estimates"""
        results = []
        for idx, row in X.iterrows():
            risk_score = 0.0
            if row.get("qty_at_url", 0) > 0:
                risk_score += 0.4
            if row.get("domain_in_ip", 0) == 1:
                risk_score += 0.3
            if row.get("qty_hyphen_domain", 0) > 2:
                risk_score += 0.2
            if row.get("params_length", 0) > 100:
                risk_score += 0.1

            risk_score = min(risk_score, 1.0)
            results.append([1 - risk_score, risk_score])
        return results


def _create_mock_model():
    """Create a mock model when dataset is unavailable"""
    global FEATURE_COLUMNS
    print("Creating mock model with heuristic rules...")

    # Define mock feature columns based on what we expect
    FEATURE_COLUMNS = [
        f"qty_{name}_url" for name in SPECIAL_CHARS
    ] + ["qty_tld_url", "length_url"] + [
        f"qty_{name}_domain" for name in SPECIAL_CHARS
    ] + ["qty_vowels_domain", "domain_length", "domain_in_ip", "server_client_domain"] + [
        f"qty_{name}_directory" for name in SPECIAL_CHARS
    ] + ["directory_length"] + [
        f"qty_{name}_file" for name in SPECIAL_CHARS
    ] + ["file_length"] + [
        f"qty_{name}_params" for name in SPECIAL_CHARS
    ] + ["params_length", "tld_present_params", "qty_params", "email_in_url"]

    model = MockPhishingModel()

    # Save it
    joblib.dump({"model": model, "feature_columns": FEATURE_COLUMNS}, MODEL_PATH)
    print(f"✅ Mock model saved to {MODEL_PATH}")
    print("💡 Tip: To use the real model, download phish_full.csv from:")
    print("   https://github.com/GregaVrbancic/Phishing-Dataset/raw/master/phish_full.csv")

    return model


def train_model(sample_frac=1.0):
    """
    sample_frac lets you use a smaller slice for a quick test run
    (e.g. 0.25 = 25% of rows, trains in a few seconds) vs. the full
    dataset for the final, submission-quality model.
    """
    global FEATURE_COLUMNS
    print(f"Loading dataset from {DATASET_PATH} ...")

    # Try to load real dataset, fallback to mock if not found
    try:
        df = pd.read_csv(DATASET_PATH)
    except FileNotFoundError:
        print(f"⚠️  Dataset not found ({DATASET_PATH}). Using mock training mode...")
        return _create_mock_model()

    network_dependent_cols = [
        "time_response", "domain_spf", "asn_ip", "time_domain_activation",
        "time_domain_expiration", "qty_ip_resolved", "qty_nameservers",
        "qty_mx_servers", "ttl_hostname", "tls_ssl_certificate", "qty_redirects",
        "url_google_index", "domain_google_index", "url_shortened",
    ]
    df = df.drop(columns=network_dependent_cols)

    if sample_frac < 1.0:
        df = df.sample(frac=sample_frac, random_state=42)
        print(f"Using {sample_frac*100:.0f}% sample -> {len(df)} rows for a quick run")

    FEATURE_COLUMNS = [c for c in df.columns if c != "phishing"]
    X = df[FEATURE_COLUMNS]
    y = df["phishing"]

    print(f"Dataset: {len(df)} URLs ({(y==1).sum()} phishing, {(y==0).sum()} legitimate)")
    print(f"Training on {len(FEATURE_COLUMNS)} lexical features (no live network lookups needed)")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    clf = RandomForestClassifier(n_estimators=200, max_depth=20, random_state=42, n_jobs=-1)
    clf.fit(X_train, y_train)

    preds = clf.predict(X_test)
    print("\n=== Model evaluation on held-out test set ===")
    print(f"Accuracy: {accuracy_score(y_test, preds):.4f}")
    print(classification_report(y_test, preds, target_names=["legitimate", "phishing"]))
    cm = confusion_matrix(y_test, preds)
    print(f"Confusion matrix:\n{cm}")

    joblib.dump({"model": clf, "feature_columns": FEATURE_COLUMNS}, MODEL_PATH)
    print(f"\nModel saved to {MODEL_PATH}")
    return clf


def load_model():
    global FEATURE_COLUMNS
    bundle = joblib.load(MODEL_PATH)
    FEATURE_COLUMNS = bundle["feature_columns"]
    return bundle["model"]


def predict_url(clf, url: str):
    raw_feats = extract_lexical_features(url)
    ordered = {col: raw_feats.get(col, 0) for col in FEATURE_COLUMNS}
    X = pd.DataFrame([ordered])
    pred = clf.predict(X)[0]
    proba = clf.predict_proba(X)[0][1]
    return {
        "url": url,
        "is_phishing": bool(pred),
        "risk_score": round(float(proba), 3),
    }


if __name__ == "__main__":
    model = train_model(sample_frac=1.0)

    print("\n=== Testing on new, unseen URLs ===")
    test_urls = [
        "https://www.instagram.com",
        "http://instagram-login-verify-account.com/secure",
        "http://10.0.0.1/admin/login.php",
        "https://www.paytm.com/wallet",
        "http://icici-bank-login-verify.security-update.com/confirm?acc=12345",
        "https://www.rkgit.edu.in",
        "http://paypal-account-verify.security-update.info/login.php?redirect=account",
    ]
    for u in test_urls:
        result = predict_url(model, u)
        verdict = "PHISHING" if result["is_phishing"] else "legitimate"
        print(f"[{verdict:>10}] risk={result['risk_score']:.2f}  {u}")
