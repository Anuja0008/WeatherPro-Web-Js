// API Configuration
const API_KEY = "";
let currentUnit = 'celsius';
let currentWeatherData = null;

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const currentTime = document.getElementById('current-time');
const currentDate = document.getElementById('current-date');
const weatherBox = document.getElementById('current-weather');
const loadingOverlay = document.getElementById('loading-overlay');
const errorModal = document.getElementById('error-modal');
const errorMessage = document.getElementById('error-message');
const closeErrorBtn = document.getElementById('close-error');

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Load default city
    searchWeather('London');
    
    // Event Listeners
    searchBtn.addEventListener('click', handleSearch);
    locationBtn.addEventListener('click', getLocationWeather);
    closeErrorBtn.addEventListener('click', () => {
        errorModal.style.display = 'none';
    });
    
    // Enter key support
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // Quick city buttons
    document.querySelectorAll('.city-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const city = btn.getAttribute('data-city');
            searchWeather(city);
        });
    });
    
    // Unit toggle buttons
    document.querySelectorAll('.unit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const unit = btn.getAttribute('data-unit');
            changeUnit(unit);
        });
    });
});

// Update date and time display
function updateDateTime() {
    const now = new Date();
    
    // Update time
    const timeOptions = { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    };
    currentTime.textContent = now.toLocaleTimeString('en-US', timeOptions);
    
    // Update date
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    currentDate.textContent = now.toLocaleDateString('en-US', dateOptions);
}

// Show loading overlay
function showLoading() {
    loadingOverlay.style.display = 'flex';
}

// Hide loading overlay
function hideLoading() {
    loadingOverlay.style.display = 'none';
}

// Show error modal
function showError(message) {
    errorMessage.textContent = message;
    errorModal.style.display = 'flex';
}

// Handle search
function handleSearch() {
    const city = cityInput.value.trim();
    if (city) {
        searchWeather(city);
    }
}

// Main weather search function
async function searchWeather(city) {
    showLoading();
    
    try {
        // Update city input
        cityInput.value = city;
        
        // Fetch current weather
        const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`;
        const currentResponse = await fetch(currentUrl);
        
        if (!currentResponse.ok) {
            if (currentResponse.status === 404) {
                throw new Error('City not found. Please check the city name and try again.');
            }
            throw new Error('Failed to fetch weather data. Please try again.');
        }
        
        const currentData = await currentResponse.json();
        currentWeatherData = currentData;
        
        // Fetch forecast data
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`;
        const forecastResponse = await fetch(forecastUrl);
        const forecastData = await forecastResponse.json();
        
        // Update UI with data
        updateCurrentWeather(currentData);
        updateHourlyForecast(forecastData);
        updateDailyForecast(forecastData);
        
        // Update last updated time
        updateLastUpdated();
        
    } catch (error) {
        console.error('Weather fetch error:', error);
        showError(error.message);
    } finally {
        hideLoading();
    }
}

// Update current weather display
function updateCurrentWeather(data) {
    // Location
    document.getElementById('location-name').innerHTML = `
        <i class="fas fa-map-marker-alt"></i>
        <span>${data.name}, ${data.sys.country}</span>
    `;
    
    // Weather date
    const now = new Date();
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    document.getElementById('weather-date').textContent = now.toLocaleDateString('en-US', dateOptions);
    
    // Temperature
    updateTemperatureDisplay();
    
    // Weather icon and description
    const iconCode = data.weather[0].icon;
    document.getElementById('weather-icon').src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    document.getElementById('weather-icon').alt = data.weather[0].description;
    document.getElementById('weather-description').textContent = data.weather[0].description;
    
    // Weather details
    document.getElementById('feels-like').textContent = convertTemperature(data.main.feels_like) + '°';
    document.getElementById('humidity').textContent = data.main.humidity + '%';
    document.getElementById('wind-speed').textContent = (data.wind.speed * 3.6).toFixed(1) + ' km/h';
    document.getElementById('pressure').textContent = data.main.pressure + ' hPa';
    document.getElementById('visibility').textContent = (data.visibility / 1000).toFixed(1) + ' km';
    
    // UV Index (simulated for demo)
    const uvIndex = Math.min(Math.round(data.clouds.all / 10), 11);
    document.getElementById('uv-index').textContent = uvIndex + ' (' + getUVLevel(uvIndex) + ')';
    
    // Sunrise and sunset
    const sunriseTime = new Date(data.sys.sunrise * 1000);
    const sunsetTime = new Date(data.sys.sunset * 1000);
    document.getElementById('sunrise').textContent = sunriseTime.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    document.getElementById('sunset').textContent = sunsetTime.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    // Rain chance (simulated)
    const rainChance = data.rain ? Math.min(Math.round(data.rain['1h'] * 10), 100) : 
                     data.clouds.all > 80 ? 30 : 
                     data.clouds.all > 50 ? 15 : 5;
    document.getElementById('rain-chance').textContent = rainChance + '%';
    
    // Cloud cover
    document.getElementById('cloud-cover').textContent = data.clouds.all + '%';
}

// Convert temperature based on selected unit
function convertTemperature(tempC) {
    if (currentUnit === 'fahrenheit') {
        return (tempC * 9/5 + 32).toFixed(1);
    }
    return tempC.toFixed(1);
}

// Update temperature display
function updateTemperatureDisplay() {
    if (!currentWeatherData) return;
    
    const tempC = currentWeatherData.main.temp;
    document.getElementById('current-temp').textContent = convertTemperature(tempC);
}

// Change temperature unit
function changeUnit(unit) {
    currentUnit = unit;
    
    // Update active button
    document.querySelectorAll('.unit-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-unit') === unit) {
            btn.classList.add('active');
        }
    });
    
    // Update temperature display
    updateTemperatureDisplay();
}

// Get UV level description
function getUVLevel(uvIndex) {
    if (uvIndex <= 2) return 'Low';
    if (uvIndex <= 5) return 'Moderate';
    if (uvIndex <= 7) return 'High';
    if (uvIndex <= 10) return 'Very High';
    return 'Extreme';
}

// Update hourly forecast
function updateHourlyForecast(forecastData) {
    const hourlyContainer = document.getElementById('hourly-forecast');
    hourlyContainer.innerHTML = '';
    
    // Get next 24 hours of forecast
    const hourlyForecasts = forecastData.list.slice(0, 8);
    
    hourlyForecasts.forEach(item => {
        const time = new Date(item.dt * 1000);
        const hour = time.getHours();
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        
        const hourlyItem = document.createElement('div');
        hourlyItem.className = 'hourly-item';
        hourlyItem.innerHTML = `
            <div class="time">${displayHour} ${period}</div>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" 
                 alt="${item.weather[0].description}">
            <div class="temp">${convertTemperature(item.main.temp)}°</div>
        `;
        
        hourlyContainer.appendChild(hourlyItem);
    });
}

// Update daily forecast
function updateDailyForecast(forecastData) {
    const dailyContainer = document.getElementById('daily-forecast');
    dailyContainer.innerHTML = '';
    
    // Group forecast by day
    const dailyForecasts = {};
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = date.toDateString();
        
        if (!dailyForecasts[dateStr]) {
            dailyForecasts[dateStr] = {
                day: day,
                temps: [],
                icons: [],
                descriptions: []
            };
        }
        
        dailyForecasts[dateStr].temps.push(item.main.temp);
        dailyForecasts[dateStr].icons.push(item.weather[0].icon);
        dailyForecasts[dateStr].descriptions.push(item.weather[0].description);
    });
    
    // Get next 5 days
    const nextDays = Object.values(dailyForecasts).slice(1, 6);
    
    nextDays.forEach(dayData => {
        // Calculate average temperature
        const avgTemp = dayData.temps.reduce((a, b) => a + b, 0) / dayData.temps.length;
        const maxTemp = Math.max(...dayData.temps);
        const minTemp = Math.min(...dayData.temps);
        
        // Get most common weather icon
        const iconCount = {};
        dayData.icons.forEach(icon => {
            iconCount[icon] = (iconCount[icon] || 0) + 1;
        });
        const mostCommonIcon = Object.keys(iconCount).reduce((a, b) => 
            iconCount[a] > iconCount[b] ? a : b
        );
        
        const dailyItem = document.createElement('div');
        dailyItem.className = 'daily-item';
        dailyItem.innerHTML = `
            <div class="day">${dayData.day}</div>
            <img src="https://openweathermap.org/img/wn/${mostCommonIcon}.png" 
                 alt="${dayData.descriptions[0]}">
            <div class="temp-range">
                ${convertTemperature(maxTemp)}° / ${convertTemperature(minTemp)}°
            </div>
        `;
        
        dailyContainer.appendChild(dailyItem);
    });
}

// Get weather by current location
function getLocationWeather() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    showLoading();
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const { latitude, longitude } = position.coords;
                
                // Get weather by coordinates
                const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`;
                const response = await fetch(url);
                
                if (!response.ok) {
                    throw new Error('Failed to fetch location weather');
                }
                
                const data = await response.json();
                currentWeatherData = data;
                
           
                const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`;
                const forecastResponse = await fetch(forecastUrl);
                const forecastData = await forecastResponse.json();
   
                updateCurrentWeather(data);
                updateHourlyForecast(forecastData);
                updateDailyForecast(forecastData);
                updateLastUpdated();
                
            } catch (error) {
                console.error('Location weather error:', error);
                showError('Could not get weather for your location');
            } finally {
                hideLoading();
            }
        },
        (error) => {
            hideLoading();
            showError('Unable to retrieve your location. Please enable location services.');
            console.error('Geolocation error:', error);
        }
    );
}


function updateLastUpdated() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    });
    document.getElementById('last-updated').textContent = `Last updated: ${timeString}`;
}