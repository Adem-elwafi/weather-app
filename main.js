function getWeather(){
    const apiKey = "e12c39c3d96027288dc5f53c80686c6a"
    const city = document.getElementById("city").value;
    if(!city){
        alert('Please enter a city');
        return; 
    }
    
    const currentWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=metric`;

    // Show loading state
    const weatherInfo = document.getElementById("weather-info");
    weatherInfo.innerHTML = 'Loading...';

    // Fetch current weather
    fetch(currentWeatherUrl)
        .then(response => {
            if (!response.ok) {
                throw new Error('City not found');
            }
            return response.json();
        })
        .then(data => {
            displayWeather(data); 
        })
        .catch(error => {
            console.error('Error fetching current weather:', error);
            weatherInfo.innerHTML = `<p>Error: ${error.message || 'Failed to fetch weather data'}</p>`;
        });

    // Fetch forecast
    fetch(forecastUrl)
        .then(response => {
            if (!response.ok) {
                throw new Error('Forecast data not available');
            }
            return response.json();
        })
        .then(data => {
            displayHourlyForecast(data.list);
        })
        .catch(error => {
            console.error('Error fetching forecast:', error);
            // Don't show error in UI as current weather might still be available
        });
}


function displayWeather(data) {
    const tempDivInfo = document.getElementById("temp-div");
    const weatherInfo = document.getElementById("weather-info");
    const weatherIcon = document.getElementById("weather-icon");
    const hourlyForecast = document.getElementById("hourly-forecast");

    // Clear previous content 
    weatherInfo.innerHTML = "";
    tempDivInfo.innerHTML = "";
    weatherIcon.innerHTML = "";

    if (data.cod === '404') {
        weatherInfo.innerHTML = `<p>City not found. Please try another location.</p>`;
        return;
    }

    const cityName = data.name;
    const country = data.sys.country;
    const temperature = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const weatherDescription = data.weather[0].description;
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;
    const pressure = data.main.pressure;
    const visibility = (data.visibility / 1000).toFixed(1); // Convert meters to km
    const iconCode = data.weather[0].icon;
    const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;

    // Format current date and time
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateString = now.toLocaleDateString('en-US', options);
    const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    // Create weather icon
    const iconImg = document.createElement('img');
    iconImg.src = iconUrl;
    iconImg.alt = weatherDescription;
    iconImg.className = 'weather-icon';
    weatherIcon.appendChild(iconImg);

    // Temperature display
    tempDivInfo.innerHTML = `
        <div class="current-temp">${temperature}°</div>
        <div class="feels-like">Feels like ${feelsLike}°</div>
        <div class="weather-desc">${weatherDescription.charAt(0).toUpperCase() + weatherDescription.slice(1)}</div>
    `;
    
    // Weather details
    weatherInfo.innerHTML = `
        <div class="location">
            <h3>${cityName}, ${country}</h3>
            <div class="datetime">${dateString} • ${timeString}</div>
        </div>
        <div class="weather-stats">
            <div class="stat">
                <span class="stat-label">Humidity</span>
                <span class="stat-value">${humidity}%</span>
            </div>
            <div class="stat">
                <span class="stat-label">Wind</span>
                <span class="stat-value">${windSpeed} m/s</span>
            </div>
            <div class="stat">
                <span class="stat-label">Pressure</span>
                <span class="stat-value">${pressure} hPa</span>
            </div>
            <div class="stat">
                <span class="stat-label">Visibility</span>
                <span class="stat-value">${visibility} km</span>
            </div>
        </div>
    `;
}

function displayHourlyForecast(hourlyData) {
    const hourlyForecastDiv = document.getElementById('hourly-forecast');
    hourlyForecastDiv.innerHTML = '<h3>Next 24 Hours:</h3><div class="hourly-container"></div>';
    const hourlyContainer = hourlyForecastDiv.querySelector('.hourly-container');
    
    // Get the next 8 data points (3-hour intervals for 24 hours)
    const next24Hours = hourlyData.slice(0, 8);
    
    next24Hours.forEach(item => {
        const time = new Date(item.dt * 1000);
        const hour = time.getHours();
        const temp = Math.round(item.main.temp);
        const iconCode = item.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}.png`;
        
        const hourElement = document.createElement('div');
        hourElement.className = 'hourly-item';
        hourElement.innerHTML = `
            <p>${hour}:00</p>
            <img src="${iconUrl}" alt="${item.weather[0].description}">
            <p>${temp}°C</p>
        `;
        
        hourlyContainer.appendChild(hourElement);
    });
}