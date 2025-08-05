// Variáveis globais
let map;
let markers = [];
let touristPoints = [];
let isMobile = window.innerWidth <= 768;
let currentLayer = 'satellite';
let satelliteLayer, streetLayer, darkLayer;

// Inicialização do mapa
async function initMap() {
    // Detectar se é dispositivo móvel
    isMobile = window.innerWidth <= 768;
    
    // Criar o mapa centrado em Brasília
    map = L.map('map').setView([-15.7975, -47.8919], isMobile ? 11 : 12);
    
    // Adicionar camada de satélite
    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });
    
    // Adicionar camada de mapa de ruas (OpenStreetMap)
    streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    
    // Adicionar camada escura
    darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    });
    
    // Adicionar camada padrão (satélite)
    satelliteLayer.addTo(map);
    
    // Carregar dados dos pontos turísticos
    await loadTouristPoints();
    
    // Configurar controles do mapa
    setupMapControls();
    
    // Configurar funcionalidade de busca
    setupSearch();
    
    // Configurar modal
    setupModal();
    
    // Adicionar listener para redimensionamento da janela
    window.addEventListener('resize', handleResize);
    
    // Configurar eventos touch para dispositivos móveis
    if (isMobile) {
        setupMobileEvents();
    }
}

// Função para lidar com redimensionamento da janela
function handleResize() {
    const wasMobile = isMobile;
    isMobile = window.innerWidth <= 768;
    
    // Se mudou de desktop para mobile ou vice-versa
    if (wasMobile !== isMobile) {
        // Ajustar zoom do mapa
        const currentZoom = map.getZoom();
        const newZoom = isMobile ? Math.min(currentZoom, 11) : currentZoom;
        map.setZoom(newZoom);
        
        // Reconfigurar eventos se necessário
        if (isMobile) {
            setupMobileEvents();
        }
    }
    
    // Invalidar tamanho do mapa para ajustar ao novo container
    setTimeout(() => {
        map.invalidateSize();
    }, 100);
}

// Configurar eventos específicos para dispositivos móveis
function setupMobileEvents() {
    // Ajustar popup para mobile
    map.on('popupopen', function(e) {
        if (isMobile) {
            const popup = e.popup;
            popup.setLatLng(e.latlng);
        }
    });
    
    // Melhorar experiência de toque
    map.on('click', function(e) {
        if (isMobile) {
            // Fechar popups abertos ao tocar no mapa
            map.closePopup();
        }
    });
}

// Variável para armazenar os dados dos pontos turísticos
let touristData = null;

// Carregar dados dos pontos turísticos
async function loadTouristPoints() {
    try {
        // Carregar dados do arquivo GeoJSON
        const response = await fetch('GEOJSON/Pontos_turisticos.geojson');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        touristData = await response.json();
        touristPoints = touristData.features;
        
        // Adicionar marcadores ao mapa
        addMarkersToMap();
        
        console.log(`Carregados ${touristPoints.length} pontos turísticos`);
        
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        
        // Verificar se é erro de CORS (arquivo aberto diretamente)
        if (error.message.includes('Failed to fetch') || error.message.includes('CORS')) {
            alert('Erro de CORS: Este projeto precisa ser executado através de um servidor web.\n\nPara resolver:\n1. Abra o terminal nesta pasta\n2. Execute: python -m http.server 8000\n3. Acesse: http://localhost:8000');
        } else {
            alert('Erro ao carregar os dados dos pontos turísticos. Verifique se o arquivo GeoJSON está disponível.');
        }
    }
}

// Adicionar marcadores ao mapa
function addMarkersToMap() {
    touristPoints.forEach(point => {
        const coordinates = point.geometry.coordinates;
        const properties = point.properties;
        
        // Criar ícone personalizado baseado na categoria
        const icon = createCustomIcon(properties.CATEGORIA, properties.NOME);
        
        // Criar marcador
        const marker = L.marker([coordinates[1], coordinates[0]], { icon: icon })
            .addTo(map)
            .bindPopup(createPopupContent(properties), {
                maxWidth: isMobile ? 250 : 300,
                className: 'custom-popup',
                closeButton: !isMobile // Remover botão de fechar em mobile para melhor UX
            });
        
        // Adicionar evento de clique para abrir modal
        marker.on('click', () => {
            showPointModal(properties);
        });
        
        markers.push(marker);
    });
}

// Criar ícone personalizado baseado na categoria
function createCustomIcon(category, name) {
    const categoryLower = category.toLowerCase();
    let iconClass = 'fas fa-map-marker-alt'; // ícone padrão
    let color = '#27ae60'; // cor padrão
    
    // Definir ícones e cores por categoria
    const categoryIcons = {
        'museu': { icon: 'fas fa-landmark', color: '#e74c3c' },
        'catedral': { icon: 'fas fa-church', color: '#9b59b6' },
        'congresso': { icon: 'fas fa-building', color: '#f39c12' },
        'palácio': { icon: 'fas fa-crown', color: '#e67e22' },
        'praça': { icon: 'fas fa-tree', color: '#27ae60' },
        'torre de transmissão': { icon: 'fas fa-broadcast-tower', color: '#3498db' },
        'planetário': { icon: 'fas fa-star', color: '#1abc9c' },
        'estádio': { icon: 'fas fa-futbol', color: '#e74c3c' },
        'parque': { icon: 'fas fa-leaf', color: '#27ae60' },
        'ponte': { icon: 'fas fa-bridge', color: '#34495e' },
        'zoológico': { icon: 'fas fa-paw', color: '#8e44ad' },
        'universidade': { icon: 'fas fa-graduation-cap', color: '#2980b9' }
    };
    
    // Verificar se é a Ponte JK para usar ícone de imagem
    if (name && name.toLowerCase().includes('ponte juscelino kubitschek')) {
        iconClass = 'fas fa-image';
        color = '#e67e22'; // Cor especial para a Ponte JK
    } else if (categoryIcons[categoryLower]) {
        iconClass = categoryIcons[categoryLower].icon;
        color = categoryIcons[categoryLower].color;
    }
    
    return L.divIcon({
        className: 'custom-marker',
        html: `<i class="${iconClass}" style="color: white;"></i>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30]
    });
}

// Criar conteúdo do popup
function createPopupContent(properties) {
    const maxDescriptionLength = isMobile ? 80 : 100;
    const description = properties.DESCRICAO.length > maxDescriptionLength 
        ? properties.DESCRICAO.substring(0, maxDescriptionLength) + '...' 
        : properties.DESCRICAO;
    
    return `
        <div class="popup-content">
            <h3>${properties.NOME}</h3>
            <span class="category-badge">${properties.CATEGORIA}</span>
            <p>${description}</p>
            <small><strong>Horário:</strong> ${properties.HORARIO}</small>
            ${isMobile ? '<br><small><em>Toque para mais detalhes</em></small>' : ''}
        </div>
    `;
}

// Configurar controles do mapa
function setupMapControls() {
    // Botão de zoom in
    document.getElementById('zoomIn').addEventListener('click', () => {
        map.zoomIn();
    });
    
    // Botão de zoom out
    document.getElementById('zoomOut').addEventListener('click', () => {
        map.zoomOut();
    });
    
    // Botão de fullscreen
    document.getElementById('fullscreen').addEventListener('click', () => {
        toggleFullscreen();
    });
    
    // Botões de controle de camadas
    document.getElementById('satelliteLayer').addEventListener('click', () => {
        switchLayer('satellite');
    });
    
    document.getElementById('streetLayer').addEventListener('click', () => {
        switchLayer('street');
    });
    
    document.getElementById('darkLayer').addEventListener('click', () => {
        switchLayer('dark');
    });
    
    // Definir camada ativa inicial
    document.getElementById('satelliteLayer').classList.add('active');
}

// Alternar fullscreen
function toggleFullscreen() {
    const mapContainer = document.getElementById('map');
    
    if (!document.fullscreenElement) {
        mapContainer.requestFullscreen().catch(err => {
            console.log('Erro ao entrar em fullscreen:', err);
        });
    } else {
        document.exitFullscreen();
    }
}

// Alternar entre camadas
function switchLayer(layerType) {
    // Remover todas as camadas
    map.removeLayer(satelliteLayer);
    map.removeLayer(streetLayer);
    map.removeLayer(darkLayer);
    
    // Remover classe ativa de todos os botões
    document.getElementById('satelliteLayer').classList.remove('active');
    document.getElementById('streetLayer').classList.remove('active');
    document.getElementById('darkLayer').classList.remove('active');
    
    // Adicionar nova camada
    switch(layerType) {
        case 'satellite':
            satelliteLayer.addTo(map);
            document.getElementById('satelliteLayer').classList.add('active');
            currentLayer = 'satellite';
            break;
        case 'street':
            streetLayer.addTo(map);
            document.getElementById('streetLayer').classList.add('active');
            currentLayer = 'street';
            break;
        case 'dark':
            darkLayer.addTo(map);
            document.getElementById('darkLayer').classList.add('active');
            currentLayer = 'dark';
            break;
    }
}

// Configurar funcionalidade de busca
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        filterMarkers(searchTerm);
    });
}

// Filtrar marcadores baseado na busca
function filterMarkers(searchTerm) {
    markers.forEach((marker, index) => {
        const point = touristPoints[index];
        const properties = point.properties;
        
        const matchesSearch = 
            properties.NOME.toLowerCase().includes(searchTerm) ||
            properties.CATEGORIA.toLowerCase().includes(searchTerm) ||
            properties.DESCRICAO.toLowerCase().includes(searchTerm);
        
        if (searchTerm === '' || matchesSearch) {
            marker.addTo(map);
        } else {
            map.removeLayer(marker);
        }
    });
}

// Configurar modal
function setupModal() {
    const modal = document.getElementById('pointModal');
    const closeBtn = document.querySelector('.close');
    
    // Fechar modal ao clicar no X
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    // Fechar modal ao clicar fora dele
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Fechar modal com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'block') {
            modal.style.display = 'none';
        }
    });
}

// Mostrar modal com detalhes do ponto
function showPointModal(properties) {
    const modal = document.getElementById('pointModal');
    const modalContent = document.getElementById('modalContent');
    
    const content = `
        <div class="point-details">
            <h2 class="point-title">${properties.NOME}</h2>
            <span class="point-category">${properties.CATEGORIA}</span>
            
            <p class="point-description">${properties.DESCRICAO}</p>
            
            <div class="point-info">
                <div class="info-item">
                    <span class="info-label">Horário de Funcionamento:</span>
                    <span class="info-value">${properties.HORARIO}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Endereço:</span>
                    <span class="info-value">${properties.ENDERECO}</span>
                </div>
            </div>
            
            ${properties.IMAGEM_URL ? `
            <div class="info-item">
                <span class="info-label">Ver no Google Maps:</span>
                <a href="${properties.IMAGEM_URL}" target="_blank" class="info-value">
                    <i class="fas fa-external-link-alt"></i> Abrir no Google Maps
                </a>
            </div>
            ` : ''}
        </div>
    `;
    
    modalContent.innerHTML = content;
    modal.style.display = 'block';
}

// Função para obter ícone FontAwesome baseado na categoria
function getCategoryIcon(category) {
    const categoryLower = category.toLowerCase();
    const iconMap = {
        'museu': 'fas fa-landmark',
        'catedral': 'fas fa-church',
        'congresso': 'fas fa-building',
        'palácio': 'fas fa-crown',
        'praça': 'fas fa-tree',
        'torre de transmissão': 'fas fa-broadcast-tower',
        'planetário': 'fas fa-star',
        'estádio': 'fas fa-futbol',
        'parque': 'fas fa-leaf',
        'ponte': 'fas fa-bridge',
        'zoológico': 'fas fa-paw',
        'universidade': 'fas fa-graduation-cap'
    };
    
    return iconMap[categoryLower] || 'fas fa-map-marker-alt';
}

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    initMap();
});

// Adicionar estilos CSS dinâmicos para os popups
const style = document.createElement('style');
style.textContent = `
    .custom-popup .leaflet-popup-content-wrapper {
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
    
    .custom-popup .leaflet-popup-content {
        margin: 0;
        padding: 15px;
    }
    
    .popup-content h3 {
        margin: 0 0 8px 0;
        color: #2c3e50;
        font-size: 1.1rem;
    }
    
    .category-badge {
        display: inline-block;
        background: #3498db;
        color: white;
        padding: 2px 8px;
        border-radius: 12px;
        font-size: 0.8rem;
        margin-bottom: 8px;
    }
    
    .popup-content p {
        margin: 8px 0;
        color: #555;
        font-size: 0.9rem;
        line-height: 1.4;
    }
    
    .popup-content small {
        color: #666;
        font-size: 0.8rem;
    }
    
    .custom-marker {
        background: #27ae60;
        border: 2px solid white;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    }
`;
document.head.appendChild(style); 