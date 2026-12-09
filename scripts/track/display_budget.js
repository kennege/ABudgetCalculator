let PLOT_COLS = (window.innerWidth < 800 || screen.width < 800) ? 1 : 2;
window.onresize = function(event) {
  PLOT_COLS = (window.innerWidth < 800 || screen.width < 800) ? 1 : 2;
  display_budget(data);
}

function display_budget(data) { // also enter time
  if (document.contains(document.getElementById('category_plot_box'))) {
    document.getElementById('category_plot_box').innerHTML = "";
  }
  let n_buckets = data.length;
  let row = -1;
  for (let i=0; i<n_buckets; i++) {
    if ((i % PLOT_COLS) == 0) {
      row+=1;
    }
    let plot_area_id = generate_plot_container(i, row);
    if (data[i].spending_saving == "spending") {
      plot_spending(data[i], plot_area_id);
    } else {
      plot_savings(data[i], plot_area_id);
    }
  }
}

function plot_spending(data, plot_area_id) {
  let dates = data.dates;
  let history = data.history;
  let scale;  
  for (let i=1;i<=10;i++)
  {
    if (get_by_id("ch" + i).checked) {
      scale = eval(get_by_id("l" + i).title);
    }
  }
  var options = {
    series:{
        stack:true,
        bars:{show: true, 
          barWidth:0.9,
        lineWidth: 0,
      }
    },
    legend:{
      position: "nw",
      backgroundOpacity: 0
    },
    grid: flot_grid(),
  };
  let period = convert_period(data.period);
  let history_bins = bin_spending(dates, history, data.weight*data.income, period);
  let budget_data = [];
  let history_data = [];
  let n_bins = Math.round(period/scale);
  n_bins = (n_bins < 1) ? 1 : n_bins;
  for (let i=0; i<n_bins; i++) {
    budget_data.push([i, (data.weight * data.income)/period]);
    if (history_bins.length > i) {
      history_data.push([i, history_bins[i]]);
    } 
  }
  let dataset = [
    {
    label : data.bucket + " budget",
    data : budget_data,
    color : '#5a6b80'
  }, 
  {
    label : "Log",
    data : history_data,
    color : '#257de0'
  }];
  let xlabel = document.head.appendChild(generate('style'));
  xlabel.innerHTML = `#${plot_area_id}::after {content: 'Time (${data.period}s)'}`; 
  $(`#${plot_area_id}`).width((0.9/PLOT_COLS)*$("#plot_row_0").width())  
  $(`#${plot_area_id}`).height((0.4/PLOT_COLS)*$("#plot_row_0").width())   
  $.plot($(`#${plot_area_id}`), dataset, options);  
  let styleElem = generate('style');
  styleElem.style.position = "absolute";
  styleElem.style.left = "50%";
  styleElem.style.bottom = "-30px";
  document.getElementById(plot_area_id).appendChild(styleElem);
}

function plot_savings(data, plot_area_id) { 
  let dates = data.dates;
  let history = data.history;
  let time; let unit; let multiplier;  
  for (let i=1;i<=10;i++)
  {
    if (get_by_id("ch" + i).checked) {
      time = get_by_id("ch" + i).name;
      unit = parseFloat(get_by_id("ch" + i).value);
      multiplier = eval(get_by_id("ch" + i).title);
    }
  }
  let date_distances = convert_dates(dates, time);
  let plot_data = [];
  let budget_data = [];
  budget_data.push([0,history[0]]);
  budget_data.push([unit, history[0] + (data.weight * data.income * multiplier)]);
 
  let history_data = [];
  for (let i=0; i<date_distances.length; i++) {
    history_data.push([date_distances[i], history[i]]);
  }
  
  let current_total = history[history.length-1];
  let current_budget = history[0] + (((data.weight * data.income * multiplier)) * (date_distances[date_distances.length-1] / unit));
  let current_diff = current_total - current_budget;
  let status = (current_diff > 0) ? "up" : "down";
  
  plot_data = [
  {
    label : data.bucket + " budget",
    data : budget_data,
    color : '#5a6b80'
  }, 
  {
    label : "Log (" + status + " $" + current_diff.toFixed(2) + ")",
    data : history_data,
    color : '#257de0'
  }]; 
  let xlabel = document.head.appendChild(generate('style'));
  xlabel.innerHTML = `#${plot_area_id}::after {content: 'Time (${time})'}`;  
  $(`#${plot_area_id}`).width((0.9/PLOT_COLS)*$("#plot_row_0").width())  
  $(`#${plot_area_id}`).height((0.4/PLOT_COLS)*$("#plot_row_0").width())  
  $.plot($(`#${plot_area_id}`), plot_data, {legend : {position: "nw", backgroundOpacity: 0}, grid: flot_grid()});
}

function bin_spending(dates, history, budget, period) {
  let bins = [];
  let bin = 0;
  let bin_num = 1;
  let bin_size = 365/period;
  for (let i=0; i<history.length; i++) {
    bin = bin + history[i];
    let date_distance = date_diff(parse_date(dates[0]), parse_date(dates[i]));  
    if (date_distance > (bin_num * bin_size)){
      bins.push((budget/period) - bin);
      bin_num = bin_num + 1;
      bin = 0;
    }
  }
  bins.push(bin);
  return bins;
}

function convert_period(period) {
  let period_scalar;
  switch (period) {
    case "year": period_scalar = 1; break;
    case "month": period_scalar = 12; break;
    case "fortnight": period_scalar = 26; break;
    case "week": period_scalar = 52; break;
    case "day": period_scalar = 365; break;
    default: period_scalar = 26; 
  }
  return period_scalar;
}

function convert_dates(dates, time) {
  let factor;
  switch (time) {
    case "hours": factor = 24; break;
    case "days": factor = 1; break;
    case "months": factor = 1/30; break;
    case "years": factor = 1/365; break;
    default: factor = 1/30; break;
  } 
  let date_distances = [0];
  let initial = parse_date(dates[0]); 
  for (let i=1; i<dates.length; i++) {
    let next = parse_date(dates[i]);
    let distance_vs_time = factor * date_diff(initial, next);
    date_distances.push(distance_vs_time);
  }
  return date_distances;
}

function generate_plot_container(plot_id, plot_row) {
  let article = get_by_id("category_plot_box");
  let row_div = "";
  if ((plot_id % PLOT_COLS) == 0) {
    row_div = generate('div');
    row_div.className = "flex-container";
    row_div.id = "plot_row_"+plot_row;
  } else {
    row_div = get_by_id("plot_row_"+plot_row);
  }
  let plot_div = generate('div');
  plot_div.style.margin = "2% 2%";
  plot_div.id = "plot_" + plot_id;
  row_div.appendChild(plot_div);
  if ((plot_id % PLOT_COLS) == 0) {
    article.appendChild(row_div);
  }
  return "plot_"+plot_id;
}

function lookup_plot_class(id) {
  let cls = "";
  switch (id) {
    case 0: cls = "flex-item-right"; break;
    case 1: cls = "flex-item-left"; break;
    default: cls = "flex-item-left";
  }
  return cls;
}

  function display_checkboxes() {
    // show_by_id('check_title');
    let checks = get_by_class('check');
    for (let i=0; i<checks.length; i++) {
      checks[i].style.display = "block";
    }
  }
  

function generate_track_box(bw_pairs) {
  let article = get_by_id('track_box');
  clear_by_id('track_box');
  let title = generate("div");
  title.innerHTML = `<div class="card-head"><h2>Enter your current totals</h2></div>`;
  article.appendChild(title);
  let div = generate('div');
  div.id = "list_div"; 
  let subtitle = generate('p');
  subtitle.id = "check_title";
  subtitle.className = "check-title";
  subtitle.style.display = "none";
  subtitle.textContent = "New budget detected. Mark each category as savings or spending.";
  div.appendChild(subtitle);
  article.appendChild(div);

  for (let i=0;i<bw_pairs.length;i++){
    let node = generate("div");
    node.className = "track-row";
    let name = bw_pairs[i].bucket;
    node.innerHTML = `<label class="name" for="${name}"></label>
      <div class="check"><label><input id="${name}_save" type="checkbox"> Saving</label>
      <label><input id="${name}_spend" type="checkbox"> Spending</label></div>
      <div class="amount">$<input name="budgetItem" id="${name}" inputmode="decimal" placeholder="0.00"></div>`;
    node.querySelector('.name').textContent = name;
    let save = node.querySelector('[id$="_save"]');
    let spend = node.querySelector('[id$="_spend"]');
    save.addEventListener('change', () => { if (save.checked) spend.checked = false; });
    spend.addEventListener('change', () => { if (spend.checked) save.checked = false; });
    div.appendChild(node); 
  } 						
  let actions = generate("div");
  actions.className = "actions";
  let done_button = generate("button");
  done_button.innerText = "Save totals";
  done_button.className = "btn";
  done_button.id = "done_button";
  done_button.type = "button";
  actions.appendChild(done_button);
  article.appendChild(actions);
}
