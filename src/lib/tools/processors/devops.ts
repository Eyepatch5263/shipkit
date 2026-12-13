import YAML from 'yaml';
import type { ToolValues } from '../types';

const ignoreRules: Record<string,string> = {
  node: 'node_modules/\nnpm-debug.log*\nyarn-debug.log*\npnpm-debug.log*\n.env*\n!.env.example\n',
  next: '.next/\nout/\nnext-env.d.ts\n',
  typescript: '*.tsbuildinfo\ndist/\n',
  vite: 'dist/\n.vite/\n',
  react: 'dist/\n',
  python: '__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.env\n',
  django: '__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.env\nstaticfiles/\n',
  java: '*.class\n.gradle/\nbuild/\ntarget/\n',
  dotnet: 'bin/\nobj/\n*.user\n*.suo\n',
  go: '*.exe\n*.test\n*.out\n/vendor/\n',
  rust: '/target/\n',
  php: '/vendor/\n.env\n',
  macos: '.DS_Store\n.AppleDouble\n.LSOverride\n',
  windows: 'Thumbs.db\nDesktop.ini\n',
  vscode: '.vscode/*\n!.vscode/extensions.json\n',
  jetbrains: '.idea/\n*.iml\n',
  docker: '*.log\n',
};
export function generateDockerfile(preset: string) {
  const selected = preset.trim().toLowerCase();
  if (selected === 'python' || selected === 'python production') return `# Add a .dockerignore that excludes .git, virtual environments, and .env files.
# Expects requirements.txt and an app.py entry point; adjust CMD for your framework.
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PORT=8000
RUN addgroup --system app && adduser --system --ingroup app app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=app:app . .
USER app
EXPOSE 8000
CMD ["python", "app.py"]
`;
  if (selected === 'static' || selected === 'static site') return `# Build your site first; this preset expects its output in ./dist.
# Add a .dockerignore to exclude .git, node_modules, and .env files.
FROM nginx:alpine
COPY ./dist/ /usr/share/nginx/html/
EXPOSE 80
`;
  if (selected === 'node' || selected === 'node.js production') return `# Expects package-lock.json plus npm run build and npm start scripts.
# Add a .dockerignore that excludes .git, node_modules, and all .env files.
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build --chown=node:node /app/ ./
USER node
EXPOSE 3000
CMD ["npm", "start"]
`;
  throw new Error('Choose a supported preset: node, python, or static.');
}
export function generateCompose(servicesText: string, portText: string) {
  const selected=[...new Set(servicesText.split(',').map((service)=>service.trim().toLowerCase()).filter(Boolean))];
  const supported=new Set(['app','postgres','redis','nginx']);
  if(!selected.length) throw new Error('Choose at least one service: app, postgres, redis, or nginx.');
  const unsupported=selected.filter((service)=>!supported.has(service));
  if(unsupported.length) throw new Error(`Unsupported service(s): ${unsupported.join(', ')}. Choose app, postgres, redis, or nginx.`);
  const port=Number(portText);
  if(!Number.isInteger(port)||port<1||port>65535) throw new Error('Application host port must be a whole number from 1 to 65535.');

  const services: Record<string,unknown>={};
  if(selected.includes('app')) {
    const environment: Record<string,string>={};
    const dependsOn: Record<string,unknown>={};
    if(selected.includes('postgres')) {
      environment.DATABASE_URL='postgresql://${POSTGRES_USER:-app}:${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}@postgres:5432/${POSTGRES_DB:-app}';
      dependsOn.postgres={condition:'service_healthy'};
    }
    if(selected.includes('redis')) environment.REDIS_URL='redis://redis:6379';
    services.app={build:'.',init:true,ports:[`${port}:3000`],environment:Object.keys(environment).length?environment:undefined,depends_on:Object.keys(dependsOn).length?dependsOn:undefined};
  }
  if(selected.includes('postgres')) services.postgres={image:'postgres:16-alpine',environment:{POSTGRES_DB:'${POSTGRES_DB:-app}',POSTGRES_USER:'${POSTGRES_USER:-app}',POSTGRES_PASSWORD:'${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}'},volumes:['postgres_data:/var/lib/postgresql/data'],healthcheck:{test:['CMD-SHELL','pg_isready -U "$${POSTGRES_USER}" -d "$${POSTGRES_DB}"'],interval:'5s',timeout:'3s',retries:10,start_period:'10s'}};
  if(selected.includes('redis')) services.redis={image:'redis:7-alpine',command:['redis-server','--appendonly','yes'],volumes:['redis_data:/data'],healthcheck:{test:['CMD','redis-cli','ping'],interval:'5s',timeout:'3s',retries:10}};
  if(selected.includes('nginx')) services.nginx={image:'nginx:alpine',ports:['8080:80'],volumes:['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'],depends_on:selected.includes('app')?['app']:undefined};

  const doc: Record<string,unknown>={services}; const volumes: Record<string,unknown>={};
  if(selected.includes('postgres')) volumes.postgres_data={};
  if(selected.includes('redis')) volumes.redis_data={};
  if(Object.keys(volumes).length) doc.volumes=volumes;
  return YAML.stringify(doc);
}
export function makeGitignore(stackText: string) {
  const aliases: Record<string,string>={'node.js':'node','next.js':'next','ts':'typescript','mac':'macos','osx':'macos','win':'windows','golang':'go','c#':'dotnet'};
  const names=stackText.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const keys=[...new Set(names.map((name)=>aliases[name]??name))];
  if(!keys.length) throw new Error('Choose at least one language or framework.');
  const unknown=keys.filter((key)=>!ignoreRules[key]); if(unknown.length) throw new Error(`Unsupported selection(s): ${unknown.join(', ')}. Try node, next, typescript, vite, react, python, django, java, dotnet, go, rust, php, macos, windows, vscode, jetbrains, docker.`);
  return `# Generated by ShipKit — review these rules for your repository.\n${keys.map((key)=>`# ${key}\n${ignoreRules[key]}`).join('\n')}`;
}
export function formatEnvironment(source: string, format: string) {
  if(source.length>1_000_000) throw new Error('The environment file is too large (maximum 1 MB).');
  if(!['env','export','json','yaml'].includes(format)) throw new Error('Choose a supported output format: env, export, json, or yaml.');
  const entries: Array<[string,string]> = [];
  const seen=new Set<string>();
  for(const [index,raw] of source.split(/\r?\n/).entries()){
    const line=raw.trim(); if(!line||line.startsWith('#')) continue;
    const match=/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if(!match) throw new Error(`Line ${index+1}: use KEY=value or export KEY=value.`);
    const key=match[1]!; let value=(match[2]??'').trim();
    if(seen.has(key)) throw new Error(`Line ${index+1}: duplicate key ${key}; keep only one assignment.`);
    seen.add(key);
    if(value.startsWith('"')||value.startsWith("'")){
      const quote=value[0]!;
      if(value.length<2||!value.endsWith(quote)) throw new Error(`Line ${index+1}: the quoted value for ${key} is not closed.`);
      value=value.slice(1,-1).replace(/\\(["'\\])/g,'$1');
    } else {
      value=value.replace(/\s+#.*$/,'').trimEnd();
    }
    if(/[\r\n]/.test(value)) throw new Error(`Line ${index+1}: multiline values are not supported.`);
    entries.push([key,value]);
  }
  if(format==='json') return JSON.stringify(Object.fromEntries(entries),null,2);
  if(format==='yaml') return YAML.stringify(Object.fromEntries(entries));
  if(format==='export') return entries.map(([key,value])=>`export ${key}='${value.replace(/'/g,"'\\''")}'`).join('\n');
  return entries.map(([key,value])=>`${key}=${value&&/^[A-Za-z0-9_./:@%-]+$/.test(value)?value:`"${value.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"`}`).join('\n');
}
export function generateNginx(mode: string, domain: string, upstream: string) {
  const host=domain.trim()||'example.com';
  if(!['proxy','static'].includes(mode)) throw new Error('Choose either a reverse proxy or static-site configuration.');
  const hasWildcard=host.startsWith('*.');
  const wildcard=hasWildcard?host.slice(2):host;
  const validHost=host==='_'&& !hasWildcard || ((!host.includes('*')||hasWildcard)&&wildcard.length<=253&&wildcard.split('.').every((label)=>/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label)));
  if(!validHost) throw new Error('Enter a valid hostname such as example.com, localhost, or *.example.com.');
  if(mode==='static') return `# Starter for an existing static build; verify root and SPA fallback paths.
# Add TLS, security headers and a deliberate cache policy before production.
server {
    listen 80;
    server_name ${host};
    server_tokens off;

    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}`;
  const target=upstream.trim()||'127.0.0.1:3000';
  const match=/^([A-Za-z0-9.-]+):(\d{1,5})$/.exec(target);
  const validTarget=match&&match[1]!.split('.').every((label)=>/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))&&Number(match[2])>=1&&Number(match[2])<=65535;
  if(!validTarget) throw new Error('Upstream must be a hostname or IPv4 address plus a port from 1 to 65535, such as app:3000.');
  return `# Starter reverse proxy. Add TLS and confirm the upstream is trusted before production.
server {
    listen 80;
    server_name ${host};
    server_tokens off;
    client_max_body_size 10m;

    location / {
        proxy_pass http://${target};
        proxy_http_version 1.1;
        proxy_connect_timeout 5s;
        proxy_read_timeout 60s;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}`;
}
export function devopsOperation(id: string, v: ToolValues) {
  switch(id){
    case 'dockerfile-generator':return generateDockerfile(String(v.preset??'node'));
    case 'docker-compose-generator':return generateCompose(String(v.services??''),String(v.port??'3000'));
    case 'gitignore-generator':return makeGitignore(String(v.stack??''));
    case 'env-formatter':return formatEnvironment(String(v.input??''),String(v.format??'env'));
    case 'nginx-config-generator':return generateNginx(String(v.mode??'proxy'),String(v.domain??''),String(v.upstream??''));
    default:throw new Error('This configuration generator is not registered.');
  }
}
