/* InventraWorks Interactive Systems & ROI Engine */
(function () {
  'use strict';

  var WORKFLOWS = {
    sap_otc: {
      title: 'SAP S/4HANA Order-to-Cash Sync',
      stages: [
        { name: 'EDI 850 Ingest', detail: 'Parse customer PO' },
        { name: 'Credit & Stock Check', detail: 'SAP OData BAPI call' },
        { name: 'Tax & Pricing Rule', detail: 'Deterministic engine' },
        { name: 'WMS Pick Release', detail: 'Dispatch warehouse tote' },
        { name: 'Ledger & Invoice', detail: 'Post AR + audit hash' }
      ],
      payload: {
        pipeline: 'iw.sap.otc.v4',
        source: 'EDI_X12_850',
        erp_target: 'SAP_S4HANA_PROD',
        order_id: 'PO-2026-88419',
        customer: 'Meridian Precision Mfg',
        line_items: 14,
        total_usd: 48920.00,
        idempotency_key: 'iw_7f9a3e0c21b4'
      },
      normalLog: [
        '[00:00.004] INGEST  EDI 850 validated against X12 schema (14 line items)',
        '[00:00.041] SAP     BAPI_SALESORDER_SIMULATE -> stock confirmed in WH-04',
        '[00:00.068] RULES   Contract tier pricing & Colorado tax rules applied',
        '[00:00.112] WMS     MQTT pick-wave #4491 dispatched to Zone B robotics',
        '[00:00.148] LEDGER  SAP AR document 90014281 committed | SHA-256 audit sealed'
      ],
      faultLog: [
        '[00:00.004] INGEST  EDI 850 validated against X12 schema (14 line items)',
        '[00:00.042] SAP     BAPI_SALESORDER_SIMULATE -> stock confirmed in WH-04',
        '[00:01.290] WARN    SAP RFC timeout on pricing node (attempt 1/3) — backoff 250ms',
        '[00:01.560] RETRY   Failover routed to warm standby OData endpoint -> 200 OK',
        '[00:01.640] WMS     Pick-wave #4491 dispatched cleanly (zero duplicate posts)',
        '[00:01.695] LEDGER  Recovered & committed | Incident ticket IW-INC-094 logged'
      ]
    },
    dynamics_inv: {
      title: 'Microsoft Dynamics 365 & Multi-Warehouse Sync',
      stages: [
        { name: 'POS & Shopify Feed', detail: 'Kafka event stream' },
        { name: 'SKU Allocation', detail: 'Margin + proximity' },
        { name: 'Dynamics 365 API', detail: 'Dataverse upsert' },
        { name: 'Carrier Label Gen', detail: 'UPS / FedEx rate' },
        { name: 'Customer Notify', detail: 'Webhook + tracking' }
      ],
      payload: {
        pipeline: 'iw.msft.omnichannel.v3',
        source: 'SHOPIFY_PLUS_EVENT',
        erp_target: 'DYNAMICS_365_SCM',
        fulfillment_hub: 'DEN-HUB-02',
        skus_reserved: 6,
        carrier: 'FEDEX_PRIORITY',
        sla_target_ms: 250
      },
      normalLog: [
        '[00:00.003] KAFKA   Consumed order batch #99210 from storefront topic',
        '[00:00.029] ALLOC   Nearest stock matched: DEN-HUB-02 (saves 1.4 transit days)',
        '[00:00.084] D365    Dataverse inventory ledger decremented atomically',
        '[00:00.139] SHIP    FedEx Priority label generated & queued for print cell',
        '[00:00.165] NOTIFY  Webhook & SMS tracking dispatch confirmed'
      ],
      faultLog: [
        '[00:00.003] KAFKA   Consumed order batch #99210 from storefront topic',
        '[00:00.031] ALLOC   Nearest stock matched: DEN-HUB-02',
        '[00:00.910] WARN    Dynamics 365 429 Too Many Requests — token bucket throttle active',
        '[00:01.180] RETRY   Batched OData $batch upsert executed cleanly (200 OK)',
        '[00:01.245] SHIP    FedEx label generated & Dataverse reconciled'
      ]
    },
    oracle_ap: {
      title: 'Oracle Cloud AP Invoice OCR & 3-Way Match',
      stages: [
        { name: 'PDF / Email Intake', detail: 'Extract vendor fields' },
        { name: 'PO & Receipt Match', detail: 'Oracle Fusion REST' },
        { name: 'Variance Guard', detail: 'Tolerance <= 0.5%' },
        { name: 'Approval Routing', detail: 'Slack / Teams sign-off' },
        { name: 'Payment Batch', detail: 'ACH / Wire schedule' }
      ],
      payload: {
        pipeline: 'iw.oracle.ap_match.v2',
        vendor: 'Apex Industrial Bearings',
        invoice_no: 'INV-77412',
        po_ref: 'PO-40192',
        variance_pct: 0.0,
        three_way_match: 'PASSED',
        amount_usd: 12480.50
      },
      normalLog: [
        '[00:00.018] OCR     Extracted 22 invoice fields (99.4% confidence score)',
        '[00:00.072] ORACLE  Matched PO-40192 & Receiving Dock #3 GRN receipt',
        '[00:00.088] GUARD   Line-item price & quantity variance: 0.00% (within policy)',
        '[00:00.119] ROUTE   Auto-approved under CFO threshold (< $25,000)',
        '[00:00.154] PAY     Scheduled for Thursday ACH batch | Audit PDF archived'
      ],
      faultLog: [
        '[00:00.018] OCR     Extracted 22 invoice fields (99.4% confidence score)',
        '[00:00.075] ORACLE  Variance detected on Freight Surcharge (+$145.00)',
        '[00:00.110] GUARD   Policy hold triggered — routed to Procurement Lead card',
        '[00:00.340] APPROVE One-click override signed with MFA token by M. Chen',
        '[00:00.392] PAY     Exception cleared & scheduled for ACH batch'
      ]
    },
    ai_intake: {
      title: '24/7 AI Lead Intake, Qualification & Dispatch',
      stages: [
        { name: 'Voice / Web Capture', detail: 'Instant <1s response' },
        { name: 'Intent & Routing', detail: 'Extract scope & urgency' },
        { name: 'Calendar / CRM Sync', detail: 'Salesforce + CalDAV' },
        { name: 'SLA Escalation', detail: 'SMS alert to owner' },
        { name: 'Follow-Up Sequence', detail: 'Reminder + brief' }
      ],
      payload: {
        pipeline: 'iw.intake.autonomous.v5',
        channel: 'WEB_AND_AFTER_HOURS_VOICE',
        lead_company: 'Front Range Dental / Fabrication',
        booked_slot: '2026-12-17T09:30:00-07:00',
        crm_record: 'SFDC-OPP-8192',
        handoff_status: 'QUALIFIED_BOOKED'
      },
      normalLog: [
        '[00:00.012] INTAKE  Inbound inquiry captured after hours (21:14 MST)',
        '[00:00.064] PARSE   Extracted service type, urgency, & contact verified',
        '[00:00.118] BOOK    Reserved open 09:30 slot in live calendar + CRM lead',
        '[00:00.145] NOTIFY  Instant SMS & email summary sent to operations owner',
        '[00:00.179] FOLLOW  Automated confirmation + 24h reminder armed'
      ],
      faultLog: [
        '[00:00.012] INTAKE  Inbound inquiry captured after hours (21:14 MST)',
        '[00:00.280] WARN    Primary CRM webhook returned 503 Service Unavailable',
        '[00:00.340] QUEUE   Payload persisted to encrypted dead-letter store',
        '[00:00.610] RETRY   CRM recovered — lead & booked calendar slot synced',
        '[00:00.640] FOLLOW  Zero lost leads; SLA confirmation sent to client'
      ]
    }
  };

  var INTEGRATIONS = [
    { name: 'SAP S/4HANA', cat: 'erp', catLabel: 'ERP & Finance', proto: 'OData v4 / BAPI / RFC / IDoc' },
    { name: 'Microsoft Dynamics 365', cat: 'erp', catLabel: 'ERP & Finance', proto: 'Dataverse REST / Azure Service Bus' },
    { name: 'Oracle Cloud & NetSuite', cat: 'erp', catLabel: 'ERP & Finance', proto: 'SuiteTalk REST / SOAP / Fusion API' },
    { name: 'QuickBooks & Xero', cat: 'erp', catLabel: 'ERP & Finance', proto: 'OAuth2 Webhooks / Batch Sync' },
    { name: 'Salesforce & HubSpot', cat: 'crm', catLabel: 'CRM & Ops', proto: 'Bulk API 2.0 / CDC Streams' },
    { name: 'ServiceNow & Jira', cat: 'crm', catLabel: 'CRM & Ops', proto: 'Incident Webhooks / Bi-Directional Sync' },
    { name: 'Shopify Plus & EDI X12', cat: 'crm', catLabel: 'CRM & Ops', proto: 'GraphQL / AS2 / 850-856-810' },
    { name: 'Snowflake & Postgres', cat: 'crm', catLabel: 'CRM & Ops', proto: 'CDC Pipelines / Warehouse ETL' },
    { name: 'OPC-UA & Modbus TCP', cat: 'industrial', catLabel: 'Industrial & IoT', proto: 'PLC Telemetry / Edge Collectors' },
    { name: 'ROS2 & Industrial Vision', cat: 'industrial', catLabel: 'Industrial & IoT', proto: 'DDS / LiDAR / Pick-and-Place' },
    { name: 'MQTT & Apache Kafka', cat: 'industrial', catLabel: 'Industrial & IoT', proto: 'High-Throughput Event Mesh' },
    { name: 'WMS & Barcode / RFID', cat: 'industrial', catLabel: 'Industrial & IoT', proto: 'ZPL Print / Sortation Control' },
    { name: 'AI Document OCR & NLP', cat: 'ai', catLabel: 'AI & Comms', proto: 'Structured Extraction / 3-Way Match' },
    { name: 'Voice & Web Intake Agents', cat: 'ai', catLabel: 'AI & Comms', proto: 'SIP / WebRTC / Calendar Booking' },
    { name: 'Twilio SMS & Email', cat: 'ai', catLabel: 'AI & Comms', proto: 'Transactional Dispatch & Escalation' },
    { name: 'Zero-Trust Auth & Audit', cat: 'ai', catLabel: 'AI & Comms', proto: 'SSO / RBAC / Immutable Logs' }
  ];

  function initSimulator() {
    var activeFlowKey = 'sap_otc';
    var simRunning = false;
    var stageEls = document.querySelectorAll('.pipe-node');
    var logEl = document.getElementById('sim-log-output');
    var payloadEl = document.getElementById('sim-payload-output');
    var faultCheckbox = document.getElementById('sim-fault-toggle');
    var runBtn = document.getElementById('sim-run-btn');

    function renderFlow(key) {
      activeFlowKey = key;
      var flow = WORKFLOWS[key];
      if (!flow) return;

      document.querySelectorAll('[data-flow]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-flow') === key);
      });

      stageEls.forEach(function (el, idx) {
        var st = flow.stages[idx];
        el.classList.remove('running', 'done', 'recovered');
        if (st) {
          el.querySelector('.pipe-step-name').textContent = st.name;
          el.querySelector('.pipe-step-status').textContent = st.detail;
        }
      });

      if (payloadEl) payloadEl.textContent = JSON.stringify(flow.payload, null, 2);
      if (logEl) logEl.textContent = 'Ready: ' + flow.title + ' — click "Run Live Trace" to simulate execution.';
    }

    function runSimulation() {
      if (simRunning) return;
      simRunning = true;
      var flow = WORKFLOWS[activeFlowKey];
      var faultMode = faultCheckbox && faultCheckbox.checked;
      var lines = faultMode ? flow.faultLog : flow.normalLog;

      if (runBtn) runBtn.disabled = true;
      if (logEl) logEl.textContent = '';

      stageEls.forEach(function (el) {
        el.classList.remove('running', 'done', 'recovered');
      });

      var stepIdx = 0;
      function advance() {
        if (stepIdx > 0) {
          var prev = stageEls[stepIdx - 1];
          prev.classList.remove('running');
          if (faultMode && stepIdx === 3) {
            prev.classList.add('recovered');
          } else {
            prev.classList.add('done');
          }
        }
        if (stepIdx < stageEls.length) {
          stageEls[stepIdx].classList.add('running');
          if (logEl && lines[stepIdx]) {
            logEl.textContent += (logEl.textContent ? '\n' : '') + lines[stepIdx];
          }
          stepIdx += 1;
          setTimeout(advance, 320);
        } else {
          if (faultMode && logEl && lines[5]) {
            logEl.textContent += '\n' + lines[5];
          }
          simRunning = false;
          if (runBtn) runBtn.disabled = false;
        }
      }
      advance();
    }

    document.querySelectorAll('[data-flow]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!simRunning) renderFlow(btn.getAttribute('data-flow'));
      });
    });

    if (runBtn) runBtn.addEventListener('click', runSimulation);
    renderFlow(activeFlowKey);
  }

  function initRoiCalculator() {
    var hoursEl = document.getElementById('roi-hours');
    var rateEl = document.getElementById('roi-rate');
    var errorsEl = document.getElementById('roi-errors');
    var setupEl = document.getElementById('roi-complexity');

    if (!hoursEl || !rateEl || !errorsEl || !setupEl) return;

    function formatCurrency(num) {
      return '$' + Math.round(num).toLocaleString('en-US');
    }

    function update() {
      var hrsWeek = Number(hoursEl.value);
      var rate = Number(rateEl.value);
      var errorCostMonth = Number(errorsEl.value);
      var buildCost = Number(setupEl.value);

      document.getElementById('roi-hours-val').textContent = hrsWeek + ' hrs/wk';
      document.getElementById('roi-rate-val').textContent = '$' + rate + '/hr';
      document.getElementById('roi-errors-val').textContent = formatCurrency(errorCostMonth) + '/mo';
      document.getElementById('roi-complexity-val').textContent = formatCurrency(buildCost);

      var automationCapture = 0.82; // 82% of repetitive work reclaimed
      var annualHoursSaved = hrsWeek * 52 * automationCapture;
      var annualLaborSaved = annualHoursSaved * rate;
      var annualErrorSaved = errorCostMonth * 12 * 0.85;
      var grossAnnualBenefit = annualLaborSaved + annualErrorSaved;
      var netFirstYear = grossAnnualBenefit - buildCost;
      var monthlyBenefit = grossAnnualBenefit / 12;
      var paybackWeeks = monthlyBenefit > 0 ? Math.max(1, Math.round((buildCost / monthlyBenefit) * 4.33)) : 0;

      document.getElementById('out-hours-saved').textContent = Math.round(annualHoursSaved).toLocaleString('en-US') + ' hrs';
      document.getElementById('out-annual-savings').textContent = formatCurrency(grossAnnualBenefit);
      document.getElementById('out-net-year1').textContent = formatCurrency(netFirstYear);
      document.getElementById('out-payback').textContent = paybackWeeks + ' weeks';

      // Update SVG bar chart widths
      var maxVal = Math.max(grossAnnualBenefit, buildCost, 1);
      var manualCost = (hrsWeek * 52 * rate) + (errorCostMonth * 12);
      var barMax = Math.max(manualCost, grossAnnualBenefit, buildCost, 1);
      var manualPct = Math.min(100, Math.round((manualCost / barMax) * 100));
      var savingsPct = Math.min(100, Math.round((grossAnnualBenefit / barMax) * 100));
      var buildPct = Math.min(100, Math.max(6, Math.round((buildCost / barMax) * 100)));

      document.getElementById('bar-manual').style.width = manualPct + '%';
      document.getElementById('bar-savings').style.width = savingsPct + '%';
      document.getElementById('bar-build').style.width = buildPct + '%';
      document.getElementById('bar-manual-txt').textContent = formatCurrency(manualCost) + '/yr';
      document.getElementById('bar-savings-txt').textContent = formatCurrency(grossAnnualBenefit) + '/yr';
      document.getElementById('bar-build-txt').textContent = formatCurrency(buildCost);
    }

    [hoursEl, rateEl, errorsEl, setupEl].forEach(function (el) {
      el.addEventListener('input', update);
    });
    update();
  }

  function initIntegrationsFilter() {
    var grid = document.getElementById('integrations-grid');
    if (!grid) return;

    function render(cat) {
      var list = cat === 'all' ? INTEGRATIONS : INTEGRATIONS.filter(function (item) {
        return item.cat === cat;
      });
      grid.innerHTML = list.map(function (item) {
        return (
          '<div class="int-card">' +
            '<div class="int-cat">' + item.catLabel + '</div>' +
            '<div class="int-name">' + item.name + '</div>' +
            '<div class="int-proto">' + item.proto + '</div>' +
          '</div>'
        );
      }).join('');

      document.querySelectorAll('[data-int-filter]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-int-filter') === cat);
      });
    }

    document.querySelectorAll('[data-int-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        render(btn.getAttribute('data-int-filter'));
      });
    });

    render('all');
  }

  function initScopeForm() {
    var form = document.getElementById('scope-form');
    var output = document.getElementById('brief-output');
    if (!form || !output) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var company = document.getElementById('f-company').value.trim() || 'Your Organization';
      var email = document.getElementById('f-email').value.trim();
      var sector = document.getElementById('f-sector').value;
      var stack = document.getElementById('f-stack').value.trim() || 'Existing ERP / CRM / Ops tools';
      var goal = document.getElementById('f-goal').value.trim() || 'End-to-end workflow automation';

      var refId = 'IW-' + Math.floor(100000 + Math.random() * 900000);
      output.style.display = 'block';
      output.innerHTML =
        '<strong>Technical Scope Brief Generated (' + refId + ')</strong><br />' +
        'Prepared for <strong>' + company + '</strong> (' + sector + ') — confirmation queued for <code>' + email + '</code>.<br />' +
        'Target Stack: <em>' + stack + '</em><br />' +
        'Recommended Phase 1: 5-day workflow telemetry audit + deterministic integration prototype for "' + goal + '".';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (window.Inventra3D && typeof window.Inventra3D.init === 'function') {
      window.Inventra3D.init();
    }
    initSimulator();
    initRoiCalculator();
    initIntegrationsFilter();
    initScopeForm();
  });
})();
