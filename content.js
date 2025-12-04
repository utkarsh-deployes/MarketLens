// ******* CONFIG *******
const ALPHA_VANTAGE_API_KEY = "YAHA API KEY JAYEGA"; 
const ALPHA_VANTAGE_URL = "https://www.alphavantage.co/query";

// ******* UTILITIES *******

// Detects agar selected text ek ticker hai (ex. TCS, INFY, AAPL)
function isLikelyTicker(text) {
  const trimmed = text.trim();

  // If it's very short and all caps, treat as ticker (AAPL, TCS, etc.)
  if (/^[A-Z.\-]{1,10}$/.test(trimmed)) {
    return true;
  }

  return false;
}

function createOrGetPanel() {
  let panel = document.getElementById("stock-helper-panel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "stock-helper-panel";
    document.body.appendChild(panel);
  }

  Object.assign(panel.style, {
    position: "fixed",
    top: "20px",
    right: "20px",
    padding: "14px",
    background: "#ffffff",
    border: "1px solid #ddd",
    borderRadius: "10px",
    boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
    zIndex: "999999",
    maxWidth: "280px",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    fontSize: "13px",
    lineHeight: "1.4",
    color: "#222"
  });

  return panel;
}

function getRiskLabel(changePercentAbs) {
  if (changePercentAbs >= 3) return "High";
  if (changePercentAbs >= 1) return "Medium";
  return "Low";
}

// ******* API CALLS *******

// Fetch live quote for a symbol
async function fetchStockQuote(symbol) {
  if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === "YOUR_ALPHA_VANTAGE_API_KEY_HERE") {
    throw new Error("Please set ALPHA_VANTAGE_API_KEY in content.js");
  }

  const url = `${ALPHA_VANTAGE_URL}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
    symbol
  )}&apikey=${ALPHA_VANTAGE_API_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Network error");

  const data = await res.json();
  const quote = data["Global Quote"];

  if (!quote || !quote["05. price"]) {
    throw new Error("No data for this symbol");
  }

  const price = parseFloat(quote["05. price"]);
  const change = parseFloat(quote["09. change"] || "0");
  const changePercentStr = quote["10. change percent"] || "0%";
  const changePercent = parseFloat(changePercentStr.replace("%", "") || "0");

  return {
    price,
    change,
    changePercent
  };
}

// Search a symbol by company name (ex. "Apple Inc" -> "AAPL")
async function searchSymbolByName(query) {
  if (!ALPHA_VANTAGE_API_KEY || ALPHA_VANTAGE_API_KEY === "YOUR_ALPHA_VANTAGE_API_KEY_HERE") {
    throw new Error("Please set ALPHA_VANTAGE_API_KEY in content.js");
  }

  const url = `${ALPHA_VANTAGE_URL}?function=SYMBOL_SEARCH&keywords=${encodeURIComponent(
    query
  )}&apikey=${ALPHA_VANTAGE_API_KEY}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Network error in symbol search");

  const data = await res.json();
  const matches = data.bestMatches || [];

  if (!matches.length) {
    throw new Error("No matching symbol found for this name");
  }

  const best = matches[0];
  const symbol = best["1. symbol"];
  const name = best["2. name"];

  if (!symbol) {
    throw new Error("Symbol not found in search result");
  }

  // Return more info if needed later
  return {
    symbol,
    name
  };
}

// ******* UI RENDER *******

function renderPanelLoading(label) {
  const panel = createOrGetPanel();
  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
      <div style="font-weight:600; font-size:14px;">${label}</div>
      <button id="stock-helper-close" style="
        border:none;
        background:transparent;
        font-size:16px;
        cursor:pointer;
        line-height:1;
      ">&times;</button>
    </div>
    <div style="font-size:12px; color:#666; margin-bottom:4px;">Fetching latest data...</div>
  `;

  panel.querySelector("#stock-helper-close").onclick = () => {
    panel.remove();
  };
}

function renderPanelError(label, message) {
  const panel = createOrGetPanel();
  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
      <div style="font-weight:600; font-size:14px;">${label}</div>
      <button id="stock-helper-close" style="
        border:none;
        background:transparent;
        font-size:16px;
        cursor:pointer;
        line-height:1;
      ">&times;</button>
    </div>
    <div style="font-size:12px; color:#c00; margin-bottom:4px;">${message}</div>
    <div style="font-size:11px; color:#777;">Tip: check your API key, symbol, or rate limits.</div>
  `;

  panel.querySelector("#stock-helper-close").onclick = () => {
    panel.remove();
  };
}

function renderPanelWithData(label, info) {
  const { price, change, changePercent } = info;
  const risk = getRiskLabel(Math.abs(changePercent));

  const panel = createOrGetPanel();
  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
      <div>
        <div style="font-weight:600; font-size:14px;">${label}</div>
        <div style="font-size:11px; color:#777;">Basic view · Not financial advice</div>
      </div>
      <button id="stock-helper-close" style="
        border:none;
        background:transparent;
        font-size:16px;
        cursor:pointer;
        line-height:1;
      ">&times;</button>
    </div>

    <div style="margin-bottom:8px;">
      <div>Price: <strong>₹${price.toFixed(2)}</strong></div>
      <div>
        Change: 
        <span style="color:${change >= 0 ? "#0a0" : "#c00"};">
          ${change.toFixed(2)} (${changePercent.toFixed(2)}%)
        </span>
      </div>
      <div>Risk (very rough): <strong>${risk}</strong></div>
    </div>

    <hr style="border:none; border-top:1px solid #eee; margin:6px 0;" />

    <div style="font-weight:600; font-size:13px; margin-bottom:4px;">Profit after tax (estimation)</div>
    <div style="font-size:12px; margin-bottom:4px;">
      <label>Quantity:
        <input id="stock-helper-qty" type="number" min="1" value="10" style="width:80px; margin-left:4px;"/>
      </label>
    </div>
    <div style="font-size:12px; margin-bottom:4px;">
      <label>Target price (₹):
        <input id="stock-helper-target" type="number" min="0" value="${(price * 1.1).toFixed(
          2
        )}" style="width:80px; margin-left:4px;"/>
      </label>
    </div>
    <div style="font-size:12px; margin-bottom:6px;">
      <label>Tax (% of profit):
        <input id="stock-helper-tax" type="number" min="0" max="50" value="15" style="width:60px; margin-left:4px;"/>
      </label>
    </div>

    <button id="stock-helper-calc" style="
      background:#111827;
      color:#fff;
      border:none;
      border-radius:6px;
      padding:6px 10px;
      font-size:12px;
      cursor:pointer;
      margin-bottom:6px;
    ">Calculate</button>

    <div id="stock-helper-result" style="font-size:12px; color:#111;"></div>
  `;

  // Close button
  panel.querySelector("#stock-helper-close").onclick = () => {
    panel.remove();
  };

  // Calculator logic
  const qtyInput = panel.querySelector("#stock-helper-qty");
  const targetInput = panel.querySelector("#stock-helper-target");
  const taxInput = panel.querySelector("#stock-helper-tax");
  const resultDiv = panel.querySelector("#stock-helper-result");
  const calcBtn = panel.querySelector("#stock-helper-calc");

  calcBtn.onclick = () => {
    const qty = parseFloat(qtyInput.value || "0");
    const target = parseFloat(targetInput.value || "0");
    const taxPercent = parseFloat(taxInput.value || "0");

    if (!qty || !target) {
      resultDiv.textContent = "Please enter valid quantity and target price.";
      resultDiv.style.color = "#c00";
      return;
    }

    const invested = price * qty;
    const futureValue = target * qty;
    const grossProfit = futureValue - invested;
    const tax = grossProfit > 0 ? (grossProfit * taxPercent) / 100 : 0;
    const netProfit = grossProfit - tax;

    let summary;
    if (netProfit > 0) {
      summary = `Estimated net profit: ₹${netProfit.toFixed(
        2
      )} after ₹${tax.toFixed(2)} tax.`;
      resultDiv.style.color = "#0a0";
    } else if (netProfit < 0) {
      summary = `Estimated net loss: ₹${Math.abs(netProfit).toFixed(2)}.`;
      resultDiv.style.color = "#c00";
    } else {
      summary = "No profit / loss at this target.";
      resultDiv.style.color = "#555";
    }

    resultDiv.textContent = summary;
  };
}

// ******* MAIN: LISTEN TO SELECTION *******

async function handleSelection() {
  const rawSelection = window.getSelection().toString();
  const selection = rawSelection.trim();
  if (!selection) return;

  let symbolToUse = null;
  let labelForPanel = selection; // what we show in the panel heading

  // Case 1: It looks like a ticker (AAPL, TCS, INFY, etc.)
  if (isLikelyTicker(selection)) {
    symbolToUse = selection.toUpperCase();
  } else {
    // Case 2: Try treating it as a company name
    // Guard so we don't trigger on entire paragraphs
    if (selection.length < 3 || selection.length > 40) {
      return;
    }

    renderPanelLoading(selection + " (searching symbol...)");

    try {
      const { symbol, name } = await searchSymbolByName(selection);
      symbolToUse = symbol.toUpperCase();
      labelForPanel = `${name} (${symbolToUse})`;
    } catch (err) {
      console.error(err);
      renderPanelError(selection, err.message || "Could not find symbol for this name.");
      return;
    }
  }

  // Now we have a symbol, fetch quote
  renderPanelLoading(labelForPanel);

  try {
    const info = await fetchStockQuote(symbolToUse);
    renderPanelWithData(labelForPanel, info);
  } catch (err) {
    console.error(err);
    renderPanelError(labelForPanel, err.message || "Failed to fetch stock data.");
  }
}

// Trigger on mouse selection and some keyboard selection
document.addEventListener("mouseup", () => {
  setTimeout(handleSelection, 50);
});

document.addEventListener("keyup", (e) => {
  if (e.key === "Shift" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
    setTimeout(handleSelection, 50);
  }
});
