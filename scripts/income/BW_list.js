class BW_list {
  constructor(){
    this.ping();
  }

  create(bw_pairs) { 
    // generate bucket list for choosing weights
    let bl = get_by_id("bucketList");  
    while(bl.firstChild){
      bl.removeChild(bl.firstChild );
    }
    let intro = generate("div");
    intro.innerHTML = `<p class="hint">Enter each weight as a fraction of your income, so the weights add up to 1. For example, Basics = 0.4 means 40%.</p>`;
    bl.appendChild(intro);
    let rows = generate('div');
    for (let i=0;i<Object.keys(bw_pairs).length;i++){
      let row = generate("div");
      row.className = "weight-row newBucket";
      let label = generate("label");
      label.htmlFor = bw_pairs[i].bucket;
      label.textContent = bw_pairs[i].bucket;
      let input = generate("input");
      input.name = "chosenBucket";
      input.id = bw_pairs[i].bucket;
      input.setAttribute("inputmode", "decimal");
      input.placeholder = "0.00";
      if (!((bw_pairs[i].weight == 0) || (isNaN(bw_pairs[i].weight)))) {
        input.value = bw_pairs[i].weight;
      }
      input.addEventListener("input", () => this.update_total());
      row.appendChild(label);
      row.appendChild(input);
      rows.appendChild(row);
    }
    bl.appendChild(rows);
    let total = generate("p");
    total.id = "weightpara";
    total.className = "weight-total";
    bl.appendChild(total);
    this.update_total();
    $('#bucket_box').show();
    $('#done_button').fadeIn(1000);
  }

  update_total() {
    let para = get_by_id("weightpara");
    let inputs = get_by_name("chosenBucket");
    if (!para) { return; }
    let sum = 0;
    let any = false;
    for (let i=0;i<inputs.length;i++) {
      let v = parseFloat(inputs[i].value);
      if (!isNaN(v)) { sum += v; any = true; }
    }
    if (!any) { para.textContent = ""; para.className = "weight-total"; return; }
    para.textContent = "Weight sum = " + sum.toFixed(2);
    para.className = "weight-total " + (Math.abs(sum - 1) < 0.005 ? "ok" : "bad");
  }

  pie_chart(bw_pairs) {
    show_by_id('pie_chart');
    let data = [];
    for (let i=0;i<bw_pairs.length;i++) {
      data.push({label: bw_pairs[i].bucket, data: bw_pairs[i].weight*10, color: chart_color(i)});
    }  
    var options = {
      series: {
        pie: {
          show: true,
          innerRadius: 0.5,
          stroke: {color: '#ffffff', width: 2},
          label: {show: false}
        }
      },
      legend: {
        show: true,
        container: $("#pie_legend"),
        labelFormatter: function(label, series) {
          return label + " (" + Math.round(series.percent) + "%)";
        }
      },
      grid: {hoverable: false}
    };
    $.plot($("#pie_chart"), data, options);  
  }

  ping = () => console.log("I am a BW_list");
}