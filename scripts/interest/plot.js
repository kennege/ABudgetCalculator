function plot(settings) { 
  let n = settings.get_num_years(); 
  let totals = settings.get_totals();
  let deposits = settings.get_deposits();
  labels = ['deposits', 'total']; 

  var options = {
    series:{
        stack:true,
        bars:{show: true, 
          barWidth:0.8,
        lineWidth: 0,
        fillColor: { colors: [ { opacity: 1 }, { opacity: 1 } ] }
      }
    },
    legend:{
      position: "nw",
      backgroundOpacity: 0
    },
    grid: flot_grid({clickable: true, hoverable: true}),
  };

  let deposit_data = GenerateData(deposits, n);
  let total_data = GenerateData(totals, n);
  let dataset = [
  {
    label : "total",
    data : total_data,
    color : '#257de0'
  },
  {
    label : "deposits",
    data : deposit_data,
    color : '#5a6b80'
  }];

  let xlabel = document.head.appendChild(document.createElement('style'));
  xlabel.innerHTML = `#flotcontainer::before {content: 'Time (years)'}`;  
  $.plot($("#flotcontainer"), dataset, options);  
  window.onresize = function(event) {
    $.plot($("#flotcontainer"), dataset, options);  
  }

  $('#plot_box').fadeIn(1000);
  $("#reset_all").fadeIn(1000);
}

function GenerateData(input_data, n){
  let data = [];
  for(i=0;i<n;i++){ 
    data.push([i + 1, input_data[i]]);
  }
  return data;
}

function showTooltip(x, y, contents, color) {     
  $('<div id="tooltip">' + contents + '</div>').css( {
    position: 'absolute',
    width: '160px',
    display: 'none',
    'font-family': 'Figtree, system-ui, sans-serif',
    'font-size': '13px',
    'border-radius': '6px',
    top: y + 5,
    left: x + 5,
    'border-width': '2px',
    'border-style': 'solid',
    'border-color': color,
    padding: '4px',
    'background-color': "#fff",
    opacity: 1
  }).appendTo("body").fadeIn(200);
}

