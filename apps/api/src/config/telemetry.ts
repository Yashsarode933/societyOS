import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { MeterProvider } from '@opentelemetry/sdk-metrics';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

let sdk: NodeSDK | null = null;
let meterProvider: MeterProvider | null = null;
let prometheusExporter: PrometheusExporter | null = null;

export const initTelemetry = () => {
  if (sdk || process.env.OTEL_ENABLED !== 'true') return;

  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
  const traceExporter = endpoint
    ? new OTLPTraceExporter({ url: `${endpoint.replace(/\/$/, '')}/v1/traces` })
    : new ConsoleSpanExporter();

  // Initialize Prometheus metrics exporter
  const prometheusPort = Number(process.env.PROMETHEUS_PORT || 9464);
  prometheusExporter = new PrometheusExporter({
    port: prometheusPort,
    endpoint: '/metrics',
  });

  sdk = new NodeSDK({
    serviceName: process.env.OTEL_SERVICE_NAME || 'societyos-api',
    traceExporter,
    metricReader: prometheusExporter,
    instrumentations: [
      getNodeAutoInstrumentations({
        '@opentelemetry/instrumentation-fs': { enabled: false },
      }),
    ],
  });

  // Set up meter provider for custom metrics
  meterProvider = new MeterProvider({
    resource: resourceFromAttributes({
      [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'societyos-api',
    }),
  });

  sdk.start();
  process.on('SIGTERM', () => {
    sdk?.shutdown().catch(() => undefined);
  });
};

export const getMeter = () => {
  if (!meterProvider) {
    meterProvider = new MeterProvider({
      resource: resourceFromAttributes({
        [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'societyos-api',
      }),
    });
  }
  return meterProvider.getMeter('societyos-api');
};

export const getPrometheusExporter = () => prometheusExporter;
