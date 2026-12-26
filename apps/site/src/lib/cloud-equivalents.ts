/**
 * The provider equivalents tables from the cloud modules (52 to 61), copied
 * verbatim from each module's `## Equivalents` table. The atlas shows a short
 * slice of these and matches the full service names in its filter, so a search
 * for DynamoDB or Pub/Sub finds the module that names it.
 *
 * Where a managed service grew from a publicly documented Google internal
 * system, that ancestor is named in the GCP cell as a trailing parenthetical,
 * e.g. "GKE (from Borg)". The atlas line and the filter carry it too, so a
 * search for Borg or Zanzibar finds the module that names it.
 */
export interface EquivalentRow {
	concept: string;
	aws: string;
	gcp: string;
	cloudflare: string;
	azure: string;
}

export const CLOUD_EQUIVALENTS: Record<string, EquivalentRow[]> = {
	'52': [
		{ concept: 'Region', aws: 'Region', gcp: 'Region', cloudflare: 'Region (data location hint)', azure: 'Region' },
		{ concept: 'Availability zone', aws: 'Availability Zone', gcp: 'Zone', cloudflare: 'Data centre (not customer-facing)', azure: 'Availability Zone' },
		{ concept: 'Virtual private network', aws: 'VPC', gcp: 'VPC', cloudflare: '(no customer VPC)', azure: 'Virtual Network (VNet)' },
		{ concept: 'Identity and access', aws: 'IAM', gcp: 'Cloud IAM', cloudflare: 'API tokens and Access', azure: 'Microsoft Entra ID and RBAC' },
		{ concept: 'Management API', aws: 'AWS Management Console / CLI', gcp: 'Google Cloud Console / gcloud', cloudflare: 'Cloudflare dashboard / API', azure: 'Azure portal / CLI' },
		{ concept: 'Infrastructure as code', aws: 'CloudFormation, CDK', gcp: 'Deployment Manager, Terraform', cloudflare: 'Terraform, Wrangler', azure: 'ARM, Bicep, Terraform' },
		{ concept: 'Edge network', aws: 'CloudFront, Global Accelerator', gcp: 'Cloud CDN', cloudflare: 'Global anycast network', azure: 'Azure Front Door' },
	],
	'53': [
		{ concept: 'Virtual machine', aws: 'EC2', gcp: 'Compute Engine', cloudflare: '(no plain VM)', azure: 'Virtual Machines' },
		{ concept: 'Managed container runner', aws: 'ECS, Fargate', gcp: 'Cloud Run', cloudflare: 'Containers', azure: 'Container Apps' },
		{ concept: 'Kubernetes', aws: 'EKS', gcp: 'GKE (from Borg)', cloudflare: '(no managed control plane)', azure: 'AKS' },
		{ concept: 'Serverless function', aws: 'Lambda', gcp: 'Cloud Functions', cloudflare: 'Workers', azure: 'Functions' },
		{ concept: 'Serverless container', aws: 'Fargate, App Runner', gcp: 'Cloud Run', cloudflare: 'Containers', azure: 'Container Apps' },
		{ concept: 'Autoscaling group', aws: 'EC2 Auto Scaling', gcp: 'Managed Instance Groups', cloudflare: '(automatic)', azure: 'Virtual Machine Scale Sets' },
	],
	'54': [
		{ concept: 'Object store', aws: 'S3', gcp: 'Cloud Storage (from Colossus, the successor to GFS)', cloudflare: 'R2', azure: 'Blob Storage' },
		{ concept: 'Block store', aws: 'EBS', gcp: 'Persistent Disk', cloudflare: '(no block volume)', azure: 'Managed Disks' },
		{ concept: 'File store', aws: 'EFS, FSx', gcp: 'Filestore', cloudflare: '(no network filesystem)', azure: 'Azure Files' },
		{ concept: 'Archive tier', aws: 'S3 Glacier Deep Archive', gcp: 'Archive', cloudflare: 'R2 Infrequent Access', azure: 'Blob Archive' },
		{ concept: 'Object lifecycle', aws: 'S3 Lifecycle', gcp: 'Object Lifecycle Management', cloudflare: 'R2 lifecycle rules', azure: 'Blob lifecycle management' },
		{ concept: 'CDN for stored objects', aws: 'CloudFront', gcp: 'Cloud CDN', cloudflare: 'Cloudflare CDN', azure: 'Azure Front Door' },
	],
	'55': [
		{ concept: 'Private network', aws: 'VPC', gcp: 'VPC (from Andromeda, on the Jupiter fabric)', cloudflare: '(global anycast, no VPC)', azure: 'Virtual Network' },
		{ concept: 'Subnet', aws: 'Subnet', gcp: 'Subnet', cloudflare: '(not customer-visible)', azure: 'Subnet' },
		{ concept: 'Load balancer', aws: 'ELB, ALB, NLB', gcp: 'Cloud Load Balancing', cloudflare: 'Load Balancing', azure: 'Load Balancer, Application Gateway' },
		{ concept: 'DNS', aws: 'Route 53', gcp: 'Cloud DNS', cloudflare: 'Cloudflare DNS', azure: 'Azure DNS' },
		{ concept: 'CDN and edge', aws: 'CloudFront', gcp: 'Cloud CDN', cloudflare: 'Cloudflare CDN', azure: 'Azure Front Door' },
		{ concept: 'Private link', aws: 'PrivateLink', gcp: 'Private Service Connect', cloudflare: 'Tunnel', azure: 'Private Link' },
		{ concept: 'Dedicated connection', aws: 'Direct Connect', gcp: 'Cloud Interconnect', cloudflare: 'Magic WAN', azure: 'ExpressRoute' },
		{ concept: 'NAT for outbound', aws: 'NAT Gateway', gcp: 'Cloud NAT', cloudflare: '(not applicable)', azure: 'NAT Gateway' },
	],
	'56': [
		{ concept: 'Relational', aws: 'RDS, Aurora', gcp: "Cloud SQL, Spanner (from Google's internal Spanner)", cloudflare: 'D1', azure: 'Azure SQL, Database for PostgreSQL' },
		{ concept: 'Key-value', aws: 'DynamoDB', gcp: "Firestore, Bigtable (from Google's internal Bigtable)", cloudflare: 'KV', azure: 'Cosmos DB' },
		{ concept: 'Document', aws: 'DocumentDB', gcp: 'Firestore', cloudflare: '(D1 with JSON, no native)', azure: 'Cosmos DB' },
		{ concept: 'Wide-column', aws: 'Keyspaces, DynamoDB', gcp: 'Bigtable', cloudflare: '(no wide-column)', azure: 'Cosmos DB Cassandra' },
		{ concept: 'Data warehouse', aws: 'Redshift', gcp: 'BigQuery (from Dremel)', cloudflare: '(R2 with an Iceberg catalog)', azure: 'Synapse' },
		{ concept: 'Cache', aws: 'ElastiCache', gcp: 'Memorystore', cloudflare: '(KV as a cache)', azure: 'Cache for Redis' },
		{ concept: 'Search', aws: 'OpenSearch', gcp: 'Vertex AI Search', cloudflare: '(Vectorize for vectors)', azure: 'Azure AI Search' },
		{ concept: 'Connection pooling', aws: 'RDS Proxy', gcp: 'Cloud SQL Auth Proxy', cloudflare: 'Hyperdrive', azure: '(built into the platform)' },
	],
	'57': [
		{ concept: 'Work queue', aws: 'SQS', gcp: 'Cloud Tasks, Pub/Sub pull', cloudflare: 'Queues', azure: 'Storage Queues, Service Bus queues' },
		{ concept: 'Pub/sub topic', aws: 'SNS', gcp: "Pub/Sub (from Google's internal publish-subscribe system)", cloudflare: 'Workers + Queues (fan-out written by hand)', azure: 'Event Grid, Service Bus topics' },
		{ concept: 'Event bus with routing', aws: 'EventBridge', gcp: 'Eventarc', cloudflare: 'Workers + Queues', azure: 'Event Grid' },
		{ concept: 'Append-only log / stream', aws: 'Kinesis Data Streams', gcp: 'Pub/Sub (retained), Dataflow', cloudflare: 'no managed log', azure: 'Event Hubs' },
		{ concept: 'Managed Kafka', aws: 'MSK', gcp: 'Managed Service for Apache Kafka', cloudflare: 'not offered', azure: 'Event Hubs (Kafka API)' },
		{ concept: 'Stream processing', aws: 'Managed Service for Apache Flink', gcp: 'Dataflow', cloudflare: 'Workers', azure: 'Stream Analytics' },
		{ concept: 'Ordering guarantee', aws: 'SQS FIFO', gcp: 'Pub/Sub ordering keys', cloudflare: 'per-queue only', azure: 'Service Bus sessions' },
		{ concept: 'Dead-letter queue', aws: 'SQS DLQ', gcp: 'Pub/Sub dead-letter topic', cloudflare: 'Queues DLQ', azure: 'Service Bus DLQ' },
		{ concept: 'Delay / scheduled delivery', aws: 'SQS delay queues', gcp: 'Cloud Tasks', cloudflare: 'Queues delays', azure: 'Service Bus scheduled messages' },
	],
	'58': [
		{ concept: 'Human directory, SSO', aws: 'IAM Identity Center', gcp: 'Cloud Identity', cloudflare: 'Cloudflare Access (Zero Trust)', azure: 'Entra ID' },
		{ concept: 'Machine identity', aws: 'IAM role', gcp: 'service account', cloudflare: 'API token, Access service token', azure: 'managed identity' },
		{ concept: 'Policy model', aws: 'IAM policies (JSON)', gcp: 'IAM roles and bindings', cloudflare: 'Access policies', azure: 'Azure RBAC' },
		{ concept: 'Temporary credentials', aws: 'STS', gcp: 'service account impersonation', cloudflare: 'Access, scoped API tokens', azure: 'managed identity token' },
		{ concept: 'Secret store', aws: 'Secrets Manager', gcp: 'Secret Manager', cloudflare: 'Secrets Store, Worker secrets', azure: 'Key Vault' },
		{ concept: 'Key management', aws: 'KMS', gcp: 'Cloud KMS', cloudflare: 'no general KMS (Keyless SSL)', azure: 'Key Vault, Managed HSM' },
		{ concept: 'Identity federation / OIDC', aws: 'IAM OIDC provider', gcp: 'Workload Identity Federation', cloudflare: 'Access OIDC', azure: 'Entra ID federation' },
		{ concept: 'Per-resource access policy', aws: 'resource policies', gcp: 'IAM conditions (from Zanzibar)', cloudflare: 'Access policies', azure: 'Azure RBAC assignments' },
	],
	'59': [
		{ concept: 'Logs', aws: 'CloudWatch Logs', gcp: 'Cloud Logging', cloudflare: 'Workers Logs, Logpush', azure: 'Azure Monitor Logs' },
		{ concept: 'Metrics', aws: 'CloudWatch Metrics', gcp: 'Cloud Monitoring (from Borgmon and Monarch)', cloudflare: 'Workers Analytics, Analytics Engine', azure: 'Azure Monitor Metrics' },
		{ concept: 'Tracing', aws: 'X-Ray', gcp: 'Cloud Trace', cloudflare: 'Workers tracing (OpenTelemetry export)', azure: 'Application Insights' },
		{ concept: 'Alerting', aws: 'CloudWatch Alarms', gcp: 'Cloud Monitoring alerts', cloudflare: 'Notifications', azure: 'Azure Monitor alerts' },
		{ concept: 'Dashboards', aws: 'CloudWatch Dashboards', gcp: 'Monitoring dashboards', cloudflare: 'Cloudflare dashboard', azure: 'Azure Monitor Workbooks' },
		{ concept: 'Log routing / export', aws: 'Logs subscription, Kinesis', gcp: 'Log Router', cloudflare: 'Logpush', azure: 'Diagnostic settings' },
		{ concept: 'Config and flags', aws: 'AppConfig', gcp: 'Runtime Config, Cloud Deploy', cloudflare: 'Workers KV, vars', azure: 'App Configuration' },
		{ concept: 'Uptime checks', aws: 'Route 53 health checks', gcp: 'Monitoring uptime checks', cloudflare: 'Cloudflare health checks', azure: 'Monitor availability tests' },
	],
	'60': [
		{ concept: 'Availability zone', aws: 'Availability Zone', gcp: 'zone', cloudflare: 'no zone concept (edge network)', azure: 'Availability Zone' },
		{ concept: 'Region', aws: 'Region', gcp: 'region', cloudflare: 'R2 locations, global edge', azure: 'region' },
		{ concept: 'Multi-region', aws: 'Regions, Global Accelerator', gcp: 'multi-region, global load balancer', cloudflare: 'global anycast network', azure: 'paired regions' },
		{ concept: 'Backup service', aws: 'AWS Backup', gcp: 'Backup and DR Service', cloudflare: 'R2 versioning (no managed backup)', azure: 'Azure Backup' },
		{ concept: 'Object versioning / replication', aws: 'S3 versioning, replication', gcp: 'Cloud Storage versioning, dual-region', cloudflare: 'R2 versioning', azure: 'Blob versioning, redundancy tiers' },
		{ concept: 'Snapshot', aws: 'EBS snapshots', gcp: 'persistent disk snapshots', cloudflare: 'no block storage', azure: 'managed disk snapshots' },
		{ concept: 'Failover DNS and health', aws: 'Route 53 health checks, failover', gcp: 'Cloud DNS, global load balancer', cloudflare: 'Cloudflare DNS and Load Balancing', azure: 'Traffic Manager' },
		{ concept: 'DR orchestration', aws: 'Elastic Disaster Recovery', gcp: 'Backup and DR Service', cloudflare: 'manual', azure: 'Site Recovery' },
		{ concept: 'Fault injection', aws: 'Fault Injection Service', gcp: 'Fault Injection', cloudflare: 'Workers, manual', azure: 'Chaos Studio' },
	],
	'61': [
		{ concept: 'Data transfer out', aws: 'Data Transfer Out', gcp: 'Network Egress', cloudflare: 'free for R2 and Workers', azure: 'Bandwidth' },
		{ concept: 'Compute on demand', aws: 'EC2', gcp: 'Compute Engine', cloudflare: 'Workers', azure: 'Virtual Machines' },
		{ concept: 'Commit for a discount', aws: 'Savings Plans, Reserved Instances', gcp: 'Committed Use Discounts', cloudflare: 'Workers paid plan', azure: 'Reservations' },
		{ concept: 'Interruptible capacity', aws: 'Spot Instances', gcp: 'Spot VMs', cloudflare: 'not offered', azure: 'Spot VMs' },
		{ concept: 'Serverless', aws: 'Lambda', gcp: 'Cloud Run, Cloud Functions', cloudflare: 'Workers', azure: 'Functions' },
		{ concept: 'Object storage', aws: 'S3', gcp: 'Cloud Storage', cloudflare: 'R2', azure: 'Blob Storage' },
		{ concept: 'Storage tiers', aws: 'S3 Glacier, Intelligent-Tiering', gcp: 'Storage classes', cloudflare: 'R2 Standard and Infrequent Access', azure: 'Blob hot, cool, archive' },
		{ concept: 'Spend analysis', aws: 'Cost Explorer', gcp: 'Cloud Billing reports', cloudflare: 'Cloudflare billing', azure: 'Cost Management' },
		{ concept: 'Budgets and alerts', aws: 'Budgets', gcp: 'Budgets and alerts', cloudflare: 'Notifications', azure: 'Cost Management budgets' },
		{ concept: 'Free tier', aws: 'AWS Free Tier', gcp: 'Free tier', cloudflare: 'Workers and R2 free tier', azure: 'Azure free account' },
	],
};

/**
 * The Google internal ancestor a GCP cell names, if it carries one. The
 * precedent is written as a trailing parenthetical containing "from", such as
 * "GKE (from Borg)" or "BigQuery (from Dremel)". A cell without an ancestor,
 * or with a plain parenthetical such as "Pub/Sub (retained)", returns null.
 */
function internalAncestor(gcp: string): string | null {
	const match = gcp.match(/\([^)]*\bfrom\b[^)]*\)/);
	return match ? match[0] : null;
}

/**
 * A compact one-line rendering for the atlas row: each concept with its AWS
 * name, six at most, then a count of the rest. Where the GCP name carries a
 * Google internal ancestor, that ancestor is shown beside the public names.
 */
export function equivalentSummary(rows: EquivalentRow[]): string {
	const head = rows
		.slice(0, 6)
		.map((r) => {
			const ancestor = internalAncestor(r.gcp);
			return ancestor ? `${r.concept}: ${r.aws} ${ancestor}` : `${r.concept}: ${r.aws}`;
		})
		.join(' · ');
	const rest = rows.length - 6;
	return rest > 0 ? `${head} +${rest} more` : head;
}

/** Every service name across the four provider columns, for the atlas filter. */
export function equivalentSearchTerms(rows: EquivalentRow[]): string {
	return rows.flatMap((r) => [r.aws, r.gcp, r.cloudflare, r.azure]).join(' ');
}
