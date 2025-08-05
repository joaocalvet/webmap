# 🚀 Como Executar o WebGIS - Pontos Turísticos de Brasília

## ⚠️ ATENÇÃO: NÃO abra o index.html diretamente!

Se você abrir o arquivo `index.html` diretamente no navegador, verá um erro de carregamento dos dados.

## ✅ Método Correto:

### 1. Abra o Terminal/Prompt de Comando
- **Windows:** Pressione `Win + R`, digite `cmd` e pressione Enter
- **Mac:** Abra o Terminal
- **Linux:** Abra o Terminal

### 2. Navegue até a pasta do projeto
```bash
cd "C:\Users\joao_\OneDrive\Documentos\WebGIS - Pontos turisticos BSB"
```

### 3. Execute o servidor Python
```bash
python -m http.server 8000
```

### 4. Abra o navegador e acesse:
```
http://localhost:8000
```

## 🎉 Pronto! O WebGIS deve funcionar perfeitamente.

## 🔧 Se não tiver Python:

### Opção 1: Node.js
```bash
npx http-server
```

### Opção 2: PHP
```bash
php -S localhost:8000
```

### Opção 3: VS Code
- Instale a extensão "Live Server"
- Clique em "Go Live" no canto inferior direito

## ❓ Por que precisa de um servidor?
O navegador bloqueia o carregamento de arquivos locais por segurança. Um servidor web resolve esse problema.

## 🆘 Se ainda der erro:
1. Verifique se está na pasta correta
2. Verifique se o Python está instalado: `python --version`
3. Tente uma porta diferente: `python -m http.server 8080`
4. Acesse: `http://localhost:8080` 