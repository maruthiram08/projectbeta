import { useState, useEffect } from 'react';
import { optimizeIPOAllocation, formatCurrency, formatPercentage } from './optimizer';
import { loadIPOData } from './data-transform';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIPO, setSelectedIPO] = useState(null);
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [optimizerInputs, setOptimizerInputs] = useState({
    totalCapital: 1500000,
    numDemats: 5,
  });
  const [optimizerResult, setOptimizerResult] = useState(null);

  // Load IPO data on component mount
  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const data = await loadIPOData();
        setIpos(data);
      } catch (err) {
        console.error('Failed to load IPO data:', err);
        setError('Failed to load IPO data. Please ensure ipo-data.json is available.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const handleOptimize = (ipo) => {
    if (!ipo) return;

    const result = optimizeIPOAllocation({
      totalCapital: optimizerInputs.totalCapital,
      numDemats: optimizerInputs.numDemats,
      ipoType: ipo.type,
      lotValue: ipo.lotValue,
      retailSubscription: ipo.subscription.rii,
      hniSmallSubscription: ipo.subscription.shni,
      hniBigSubscription: ipo.subscription.bhni
    });

    // Always set the result (even if it's an error) and switch to optimizer tab
    setOptimizerResult(result);
    setSelectedIPO(ipo);
    setActiveTab('optimizer');
  };

  const handleInputChange = (field, value) => {
    setOptimizerInputs(prev => ({
      ...prev,
      [field]: parseFloat(value) || 0
    }));
  };

  const recalculateOptimizer = () => {
    if (selectedIPO) {
      handleOptimize(selectedIPO);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="container header-content">
          <div className="logo">
            <div className="logo-icon">📈</div>
            <span className="logo-text">IPO Optimizer</span>
          </div>
          <nav className="nav">
            <button
              className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Dashboard
            </button>
            <button
              className={`nav-link ${activeTab === 'optimizer' ? 'active' : ''}`}
              onClick={() => setActiveTab('optimizer')}
            >
              Optimizer
            </button>
            <button
              className={`nav-link ${activeTab === 'ipos' ? 'active' : ''}`}
              onClick={() => setActiveTab('ipos')}
            >
              All IPOs
            </button>
          </nav>
        </div>
      </header>

      <main className="container">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <section className="dashboard-section animate-fade-in">
            <div className="section-header">
              <h1>Live IPO Dashboard</h1>
              <p className="text-muted">Track and optimize your IPO investments in real-time</p>
            </div>

            {/* Stats Overview */}
            <div className="stats-grid mt-3">
              <div className="stat-card">
                <div className="stat-value">{loading ? '...' : ipos.filter(i => i.status === 'live').length}</div>
                <div className="stat-label">Live IPOs</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{loading ? '...' : ipos.length}</div>
                <div className="stat-label">Total IPOs</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{optimizerInputs.numDemats}</div>
                <div className="stat-label">Demats Available</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">₹{(optimizerInputs.totalCapital / 100000).toFixed(0)}L</div>
                <div className="stat-label">Your Capital</div>
              </div>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="text-center mt-4">
                <div className="loading-spinner">⏳ Loading IPO data...</div>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="alert alert-error mt-4">
                <strong>Error:</strong> {error}
              </div>
            )}

            {/* Live IPOs */}
            {!loading && !error && (
              <>
                <h2 className="mt-4 mb-2">🔴 Currently Open</h2>
                <div className="ipo-grid">
                  {ipos.filter(ipo => ipo.status === 'live').map((ipo, index) => (
                    <div key={ipo.id} className={`ipo-card animate-fade-in stagger-${index + 1}`}>
                      <div className="ipo-card-header">
                        <div className="ipo-name">{ipo.name}</div>
                        <div className="ipo-meta">
                          <span className="badge badge-success">
                            <span className="status-dot live"></span>
                            Live
                          </span>
                          <span className="badge badge-primary">{ipo.type.toUpperCase()}</span>
                        </div>
                      </div>
                      <div className="ipo-card-body">
                        <div className="ipo-stats">
                          <div className="ipo-stat">
                            <div className="ipo-stat-value">{ipo.subscription.total}x</div>
                            <div className="ipo-stat-label">Total Sub</div>
                          </div>
                          <div className="ipo-stat">
                            <div className="ipo-stat-value" style={{ color: 'var(--accent-success)' }}>
                              +₹{ipo.gmp}
                            </div>
                            <div className="ipo-stat-label">GMP</div>
                          </div>
                          <div className="ipo-stat">
                            <div className="ipo-stat-value">₹{ipo.price}</div>
                            <div className="ipo-stat-label">Price</div>
                          </div>
                        </div>
                        <div className="subscription-breakdown">
                          <div className="sub-row">
                            <span className="sub-label">RII (Retail)</span>
                            <span className="sub-value">{ipo.subscription.rii}x</span>
                          </div>
                          <div className="sub-row">
                            <span className="sub-label">sHNI</span>
                            <span className="sub-value">{ipo.subscription.shni}x</span>
                          </div>
                          <div className="sub-row">
                            <span className="sub-label">bHNI</span>
                            <span className="sub-value">{ipo.subscription.bhni}x</span>
                          </div>
                        </div>
                        <div className="ipo-subscription-bar">
                          <div
                            className="ipo-subscription-fill"
                            style={{ width: `${Math.min(100, ipo.subscription.total * 10)}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="ipo-card-footer">
                        <span className="text-muted">Closes: {ipo.closeDate}</span>
                        <button
                          className="btn btn-primary"
                          onClick={() => handleOptimize(ipo)}
                        >
                          Optimize →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* Optimizer Tab */}
        {activeTab === 'optimizer' && (
          <section className="optimizer-section animate-fade-in">
            <div className="optimizer-grid">
              {/* Input Form */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">⚙️ Configuration</h3>
                </div>

                {/* IPO Selector */}
                <div className="form-group">
                  <label className="form-label">Select IPO</label>
                  <select
                    className="form-select"
                    value={selectedIPO?.id || ''}
                    onChange={(e) => {
                      const ipo = ipos.find(i => i.id === parseInt(e.target.value));
                      if (ipo) handleOptimize(ipo);
                    }}
                    disabled={loading}
                  >
                    <option value="">{loading ? 'Loading...' : 'Choose an IPO...'}</option>
                    {ipos.map(ipo => (
                      <option key={ipo.id} value={ipo.id}>
                        {ipo.name} ({ipo.subscription.total}x)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Total Capital Available</label>
                  <div className="form-input-group">
                    <span className="form-input-prefix">₹</span>
                    <input
                      type="number"
                      className="form-input"
                      value={optimizerInputs.totalCapital}
                      onChange={(e) => handleInputChange('totalCapital', e.target.value)}
                      placeholder="1500000"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Number of Demat Accounts (Unique PANs)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={optimizerInputs.numDemats}
                    onChange={(e) => handleInputChange('numDemats', e.target.value)}
                    min="1"
                    max="20"
                  />
                </div>

                {selectedIPO && (
                  <div className="selected-ipo-info">
                    <h4>Selected: {selectedIPO.name}</h4>
                    <div className="info-grid">
                      <div className="info-item">
                        <span className="info-label">Type</span>
                        <span className="info-value badge badge-primary">{selectedIPO.type.toUpperCase()}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Lot Value</span>
                        <span className="info-value">{formatCurrency(selectedIPO.lotValue)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">RII Sub</span>
                        <span className="info-value">{selectedIPO.subscription.rii}x</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">sHNI Sub</span>
                        <span className="info-value">{selectedIPO.subscription.shni}x</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">bHNI Sub</span>
                        <span className="info-value">{selectedIPO.subscription.bhni}x</span>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  className="btn btn-primary btn-block btn-lg mt-3"
                  onClick={recalculateOptimizer}
                  disabled={!selectedIPO}
                >
                  🚀 Calculate Optimal Allocation
                </button>
              </div>

              {/* Results */}
              <div className="card result-card">
                {optimizerResult?.success ? (
                  <>
                    <div className="result-header">
                      <div className="strategy-badge">
                        <span className={`badge ${optimizerResult.ipoType === 'sme' ? 'badge-warning' : 'badge-primary'}`}>
                          {optimizerResult.ipoType?.toUpperCase()}
                        </span>
                        <span className="strategy-name">{optimizerResult.strategyName?.replace(/_/g, ' ')}</span>
                      </div>
                      <div className="result-ev">
                        {optimizerResult.recommendation.expectedAllotments.toFixed(2)}
                      </div>
                      <div className="result-ev-label">Expected Allotments</div>
                      {optimizerResult.recommendation.guaranteedAllotments > 0 && (
                        <div className="guaranteed-banner">
                          🎯 {optimizerResult.recommendation.guaranteedAllotments} Guaranteed Allotment{optimizerResult.recommendation.guaranteedAllotments > 1 ? 's' : ''}!
                        </div>
                      )}
                      {optimizerResult.warnings?.length > 0 && (
                        <div className="warnings-container">
                          {optimizerResult.warnings.map((warning, idx) => (
                            <div key={idx} className="warning-item">⚠️ {warning}</div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Allocation Bar */}
                    {optimizerResult.recommendation.totalCapitalDeployed > 0 && (
                      <div className="allocation-bar">
                        {optimizerResult.recommendation.breakdown.retail.totalAmount > 0 && (
                          <div
                            className="allocation-segment retail"
                            style={{
                              width: `${(optimizerResult.recommendation.breakdown.retail.totalAmount / optimizerResult.recommendation.totalCapitalDeployed) * 100}%`
                            }}
                          ></div>
                        )}
                        {optimizerResult.recommendation.breakdown.hniSmall.totalAmount > 0 && (
                          <div
                            className="allocation-segment hni-small"
                            style={{
                              width: `${(optimizerResult.recommendation.breakdown.hniSmall.totalAmount / optimizerResult.recommendation.totalCapitalDeployed) * 100}%`
                            }}
                          ></div>
                        )}
                        {optimizerResult.recommendation.breakdown.hniBig.totalAmount > 0 && (
                          <div
                            className="allocation-segment hni-big"
                            style={{
                              width: `${(optimizerResult.recommendation.breakdown.hniBig.totalAmount / optimizerResult.recommendation.totalCapitalDeployed) * 100}%`
                            }}
                          ></div>
                        )}
                      </div>
                    )}

                    <div className="allocation-legend">
                      <div className="legend-item">
                        <span className="legend-dot retail"></span>
                        Retail
                        <span className="allotment-type">({optimizerResult.recommendation.breakdown.retail.allotmentType})</span>
                        {optimizerResult.categoryStatus?.retailGuaranteed && <span className="guaranteed-tag">✓ GUARANTEED</span>}
                      </div>
                      <div className="legend-item">
                        <span className="legend-dot hni-small"></span>
                        Small HNI
                        <span className="allotment-type">({optimizerResult.recommendation.breakdown.hniSmall.allotmentType})</span>
                        {optimizerResult.categoryStatus?.hniSmallGuaranteed && <span className="guaranteed-tag">✓ GUARANTEED</span>}
                      </div>
                      <div className="legend-item">
                        <span className="legend-dot hni-big"></span>
                        Big HNI
                        <span className="allotment-type">({optimizerResult.recommendation.breakdown.hniBig.allotmentType})</span>
                        {optimizerResult.categoryStatus?.hniBigGuaranteed && <span className="guaranteed-tag">✓ GUARANTEED</span>}
                      </div>
                    </div>

                    {/* Recommendation Cards */}
                    <div className="recommendation-grid">
                      <div className={`recommendation-card ${optimizerResult.recommendation.breakdown.retail.isGuaranteed ? 'guaranteed' : ''}`}>
                        <div className="rec-category">
                          Retail Applications
                          {optimizerResult.recommendation.breakdown.retail.isGuaranteed && (
                            <span className="badge badge-success" style={{ marginLeft: '0.5rem', fontSize: '0.625rem' }}>GUARANTEED</span>
                          )}
                        </div>
                        <div className="rec-value retail">
                          {optimizerResult.recommendation.retailApplications}
                        </div>
                        <div className="rec-amount">
                          {formatCurrency(optimizerResult.recommendation.breakdown.retail.totalAmount)}
                        </div>
                        <div className="prob-bar-container">
                          <div className="prob-bar-label">
                            <span>Probability</span>
                            <span>{formatPercentage(optimizerResult.probabilities.retail)}</span>
                          </div>
                          <div className="prob-bar">
                            <div
                              className="prob-bar-fill"
                              style={{
                                width: `${Math.min(100, optimizerResult.probabilities.retail * 100)}%`,
                                background: optimizerResult.recommendation.breakdown.retail.isGuaranteed
                                  ? 'var(--accent-success)'
                                  : 'var(--accent-primary)'
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      <div className={`recommendation-card ${optimizerResult.recommendation.breakdown.hniSmall.isGuaranteed ? 'guaranteed' : ''}`}>
                        <div className="rec-category">
                          Small HNI Applications
                          {optimizerResult.recommendation.breakdown.hniSmall.isGuaranteed && (
                            <span className="badge badge-success" style={{ marginLeft: '0.5rem', fontSize: '0.625rem' }}>GUARANTEED</span>
                          )}
                        </div>
                        <div className="rec-value hni-small">
                          {optimizerResult.recommendation.hniSmallApplications}
                        </div>
                        <div className="rec-amount">
                          {formatCurrency(optimizerResult.recommendation.breakdown.hniSmall.totalAmount)}
                        </div>
                        <div className="prob-bar-container">
                          <div className="prob-bar-label">
                            <span>Probability</span>
                            <span>{formatPercentage(optimizerResult.probabilities.hniSmall)}</span>
                          </div>
                          <div className="prob-bar">
                            <div
                              className="prob-bar-fill"
                              style={{
                                width: typeof optimizerResult.probabilities.hniSmall === 'string'
                                  ? '100%'
                                  : `${Math.min(100, optimizerResult.probabilities.hniSmall * 100)}%`,
                                background: optimizerResult.recommendation.breakdown.hniSmall.isGuaranteed
                                  ? 'var(--accent-success)'
                                  : 'var(--accent-secondary)'
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      <div className={`recommendation-card ${optimizerResult.recommendation.breakdown.hniBig.isGuaranteed ? 'guaranteed' : ''}`}>
                        <div className="rec-category">
                          Big HNI Applications
                          {optimizerResult.recommendation.breakdown.hniBig.isGuaranteed && (
                            <span className="badge badge-success" style={{ marginLeft: '0.5rem', fontSize: '0.625rem' }}>GUARANTEED</span>
                          )}
                        </div>
                        <div className="rec-value hni-big">
                          {optimizerResult.recommendation.hniBigApplications}
                        </div>
                        <div className="rec-amount">
                          {formatCurrency(optimizerResult.recommendation.breakdown.hniBig.totalAmount)}
                        </div>
                        <div className="prob-bar-container">
                          <div className="prob-bar-label">
                            <span>Probability</span>
                            <span>{formatPercentage(optimizerResult.probabilities.hniBig)}</span>
                          </div>
                          <div className="prob-bar">
                            <div
                              className="prob-bar-fill"
                              style={{
                                width: typeof optimizerResult.probabilities.hniBig === 'string'
                                  ? '100%'
                                  : `${Math.min(100, optimizerResult.probabilities.hniBig * 100)}%`,
                                background: optimizerResult.recommendation.breakdown.hniBig.isGuaranteed
                                  ? 'var(--accent-success)'
                                  : 'var(--accent-success)'
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="result-summary mt-3">
                      <div className="summary-row">
                        <span>Total Capital Deployed</span>
                        <span className="summary-value">{formatCurrency(optimizerResult.recommendation.totalCapitalDeployed)}</span>
                      </div>
                      <div className="summary-row">
                        <span>Unused Capital</span>
                        <span className="summary-value text-muted">{formatCurrency(optimizerResult.recommendation.unusedCapital)}</span>
                      </div>
                      <div className="summary-row">
                        <span>Demats Used</span>
                        <span className="summary-value">
                          {optimizerResult.recommendation.dematsUsed} / {optimizerInputs.numDemats}
                        </span>
                      </div>
                      {optimizerResult.recommendation.guaranteedAllotments > 0 && (
                        <div className="summary-row highlight">
                          <span>🎯 Guaranteed Allotments</span>
                          <span className="summary-value text-success">{optimizerResult.recommendation.guaranteedAllotments}</span>
                        </div>
                      )}
                    </div>

                    {/* Top Alternatives */}
                    {(optimizerResult.topCombinations?.length > 1 || optimizerResult.allOptions?.length > 1) && (
                      <div className="alternatives mt-3">
                        <h4 className="mb-2">Alternative Allocations</h4>
                        <div className="table-container">
                          <table className="table">
                            <thead>
                              <tr>
                                <th>Retail</th>
                                <th>sHNI</th>
                                <th>bHNI</th>
                                <th>Cost</th>
                                <th>Expected</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(optimizerResult.topCombinations || optimizerResult.allOptions || []).slice(0, 5).map((combo, index) => (
                                <tr key={index} className={index === 0 ? 'best-row' : ''}>
                                  <td>{combo.retailApps || combo.r || 0}</td>
                                  <td>{combo.hniSmallApps || combo.hs || 0}</td>
                                  <td>{combo.hniBigApps || combo.hb || 0}</td>
                                  <td>{formatCurrency(combo.totalCost)}</td>
                                  <td className="text-success">{(combo.expectedAllotments || combo.expectedLots || combo.ev || 0).toFixed(3)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                ) : optimizerResult?.success === false ? (
                  <div className="no-result">
                    <div className="no-result-icon">⚠️</div>
                    <h3>Unable to Optimize</h3>
                    <p className="text-muted">
                      {optimizerResult.message || 'This IPO cannot be optimized due to missing or invalid data.'}
                    </p>
                    <p className="text-muted" style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
                      Please select a different IPO with complete subscription information.
                    </p>
                  </div>
                ) : (
                  <div className="no-result">
                    <div className="no-result-icon">📊</div>
                    <h3>Select an IPO to Optimize</h3>
                    <p className="text-muted">
                      Choose an IPO from the dropdown or click "Optimize" on any IPO card to see the optimal allocation strategy.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* All IPOs Tab */}
        {activeTab === 'ipos' && (
          <section className="ipos-section animate-fade-in">
            <div className="section-header">
              <h1>All IPOs</h1>
              <p className="text-muted">Complete list of current and recent IPOs</p>
            </div>

            <div className="table-container mt-3">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Price</th>
                    <th>Size</th>
                    <th>Total Sub</th>
                    <th>RII</th>
                    <th>sHNI</th>
                    <th>bHNI</th>
                    <th>GMP</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan="11" className="text-center">Loading IPO data...</td>
                    </tr>
                  )}
                  {error && (
                    <tr>
                      <td colSpan="11" className="text-center text-error">{error}</td>
                    </tr>
                  )}
                  {!loading && !error && ipos.map(ipo => (
                    <tr key={ipo.id}>
                      <td><strong>{ipo.name}</strong></td>
                      <td>
                        <span className="badge badge-primary">{ipo.type.toUpperCase()}</span>
                      </td>
                      <td>
                        <span className={`badge ${ipo.status === 'live' ? 'badge-success' : 'badge-warning'}`}>
                          {ipo.status === 'live' && <span className="status-dot live"></span>}
                          {ipo.status.toUpperCase()}
                        </span>
                      </td>
                      <td>₹{ipo.price}</td>
                      <td>{ipo.size}</td>
                      <td><strong>{ipo.subscription.total}x</strong></td>
                      <td>{ipo.subscription.rii}x</td>
                      <td>{ipo.subscription.shni}x</td>
                      <td>{ipo.subscription.bhni}x</td>
                      <td className="text-success">+₹{ipo.gmp}</td>
                      <td>
                        <button
                          className="btn btn-secondary"
                          onClick={() => handleOptimize(ipo)}
                        >
                          Optimize
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container text-center">
          <p className="text-muted">
            IPO Optimizer © 2025 • Data refreshed from InvestorGain
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
