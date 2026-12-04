import { RagDocument } from '../types.js';

export const ragKnowledgeBase: RagDocument[] = [
  {
    id: 'doc-aws-saa-c03-overview',
    title: 'AWS Certified Solutions Architect - Associate (SAA-C03) Exam Blueprint',
    category: 'AWS SAA-C03',
    tags: ['aws', 'saa-c03', 'architecture', 'certification', 'exam-guide'],
    content: `
AWS Certified Solutions Architect - Associate (SAA-C03) Exam Guide:
The exam validates technical expertise in designing resilient, high-performing, secure, and cost-optimized architectures on AWS.
Official Domains:
- Domain 1: Design Secure Architectures (30% of exam weight) - IAM, Encryption at rest and in transit, Security Groups, NACLs, AWS KMS, Secrets Manager, GuardDuty, AWS Shield.
- Domain 2: Design Resilient Architectures (26% of exam weight) - Multi-AZ VPC deployment, Auto Scaling, ELB (ALB/NLB), Route 53 routing policies, AWS Lambda serverless resiliency, Disaster Recovery (RTO/RPO).
- Domain 3: Design High-Performing Architectures (24% of exam weight) - S3 Storage Classes, Elasticache (Redis/Memcached), EBS performance types (gp3, io2), Aurora Serverless, CloudFront CDN, DynamoDB DAX.
- Domain 4: Design Cost-Optimized Architectures (20% of exam weight) - Savings Plans & Reserved Instances, S3 Lifecycle Rules, AWS Budgets, Compute Optimizer, Aurora Serverless auto-scaling.
Prerequisites: Basic networking (IPv4, CIDR, subnets), fundamental cloud concepts, Linux command line basics.
Total Preparation Time: 40-60 study hours depending on hands-on lab experience.
    `.trim(),
  },
  {
    id: 'doc-aws-vpc-networking',
    title: 'AWS VPC Networking Deep Dive: Subnets, NAT Gateways & Route Tables',
    category: 'AWS SAA-C03',
    tags: ['aws', 'vpc', 'networking', 'cidr', 'subnets', 'routing', 'saa-c03'],
    content: `
AWS Virtual Private Cloud (VPC) Architecture Principles:
- IP Allocation & CIDR: Maximum VPC CIDR mask block size is /16 (65,536 IPs). Minimum is /28 (16 IPs). AWS reserves 5 IP addresses per subnet (.0 network, .1 router, .2 DNS, .3 reserved, .255 broadcast).
- Public vs Private Subnets: Public subnets have a route to an Internet Gateway (IGW). Private subnets route outbound traffic via a NAT Gateway or NAT Instance located in a public subnet.
- Security Groups vs NACLs: Security Groups are stateful at the EC2 instance level (allow rules only). Network ACLs (NACLs) are stateless at the subnet level (allow and deny rules evaluated in rule number order).
- VPC Peering & Transit Gateway: VPC Peering connections are non-transitive. AWS Transit Gateway connects thousands of VPCs and on-premises networks via a central hub topology.
- VPC Endpoints: Interface Endpoints (powered by AWS PrivateLink) and Gateway Endpoints (for Amazon S3 and DynamoDB without routing through public internet).
    `.trim(),
  },
  {
    id: 'doc-aws-storage-db',
    title: 'AWS Storage & Database Selection Patterns (SAA-C03)',
    category: 'AWS SAA-C03',
    tags: ['aws', 's3', 'ebs', 'efs', 'dynamodb', 'aurora', 'rds'],
    content: `
AWS Storage & Database Architectural Decision Framework:
1. Object Storage: Amazon S3 (Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant Retrieval, Glacier Flexible, Glacier Deep Archive). S3 Object Lock for WORM compliance.
2. Block Storage: EBS General Purpose SSD (gp3), Provisioned IOPS (io2 Block Express for mission-critical databases), Throughput Optimized HDD (st1 for big data/log pipelines).
3. File Storage: Amazon EFS (POSIX compliant for Linux EC2 instances, NFSv4), Amazon FSx for Windows File Server (SMB protocol, Active Directory integration), Amazon FSx for Lustre (HPC high throughput).
4. Relational DBs: Amazon RDS (PostgreSQL, MySQL, Oracle, SQL Server) multi-AZ synchronous replication for High Availability. Amazon Aurora with 6-way replication across 3 AZs and storage auto-expansion up to 128TB.
5. NoSQL & In-Memory: Amazon DynamoDB (single-digit millisecond latency, Global Tables for multi-region active-active), Amazon ElastiCache (Redis for data structure persistence, Memcached for simple key-value caching).
    `.trim(),
  },
  {
    id: 'doc-aws-compute-ha',
    title: 'AWS Compute, Load Balancing & High Availability (SAA-C03)',
    category: 'AWS SAA-C03',
    tags: ['aws', 'ec2', 'alb', 'nlb', 'auto-scaling', 'ecs', 'lambda'],
    content: `
Compute & High Availability Patterns for SAA-C03:
- EC2 Purchasing Models: On-Demand (spiky workloads), Spot Instances (up to 90% discount, fault-tolerant stateless workloads, 2-minute interruption notification), Reserved Instances (1 or 3 year commitment), Savings Plans.
- Elastic Load Balancing: Application Load Balancer (ALB) for HTTP/HTTPS Layer 7 path-based and host-based routing. Network Load Balancer (NLB) for TCP/UDP Layer 4 ultra-high performance and static IP requirements.
- Auto Scaling Groups (ASG): Target tracking scaling, step scaling, scheduled scaling. Health checks linked to ALB target groups.
- Serverless & Containers: AWS Lambda (stateless functions up to 15-minute execution limit), Amazon ECS (Fargate serverless launch type vs EC2 launch type), Amazon EKS (managed Kubernetes).
    `.trim(),
  },
  {
    id: 'doc-gcp-ace-overview',
    title: 'Google Cloud Associate Cloud Engineer (ACE) Certification Path',
    category: 'GCP ACE',
    tags: ['gcp', 'google-cloud', 'ace', 'kubernetes', 'gke', 'cloud-run'],
    content: `
Google Associate Cloud Engineer (ACE) Blueprint:
Focuses on deploying applications, monitoring operations, and managing cloud solutions on Google Cloud Platform.
Key Core Areas:
- GCP IAM & Organizations: Resource hierarchy (Organization > Folders > Projects > Resources), IAM roles (Primitive, Predefined, Custom), Service Accounts.
- Compute Engine & Cloud Run: VM instances, Managed Instance Groups (MIGs), serverless container deployment via Cloud Run.
- Google Kubernetes Engine (GKE): Cluster creation, pods, deployments, services, ingress controllers, GKE Autopilot vs Standard.
- GCP Storage & Data: Cloud Storage buckets, Cloud SQL (PostgreSQL/MySQL), Cloud Spanner (globally distributed SQL), BigQuery (data warehouse).
- VPC & Networking: Global VPCs, subnets, Cloud Load Balancing (Global HTTP(S) LB), Cloud Armor for DDoS protection.
    `.trim(),
  },
  {
    id: 'doc-security-plus-overview',
    title: 'CompTIA Security+ (SY0-701) Core Domains & Hands-on Roadmap',
    category: 'CompTIA Security+',
    tags: ['comptia', 'security-plus', 'sy0-701', 'cybersecurity', 'network-security'],
    content: `
CompTIA Security+ (SY0-701) Exam Focus Areas:
- General Security Concepts (12%): Security controls, CIA triad, AAA framework, non-repudiation.
- Threats, Vulnerabilities & Mitigations (22%): Social engineering, malware, zero-day exploits, vulnerability management.
- Security Architecture (18%): Zero Trust Architecture (ZTA), network segmentation, cloud security models, cryptographic implementations (AES-256, RSA, ECC).
- Security Operations (28%): Incident response lifecycle, SIEM analysis, forensic evidence collection, log management.
- Security Program Management & Oversight (20%): Risk management, compliance frameworks (NIST SP 800-53, ISO 27001, GDPR), third-party risk.
    `.trim(),
  },
];
