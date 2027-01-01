(function(){
  "use strict";
  const data=window.ROADMAP;
  const el=(tag, className, content)=>{const node=document.createElement(tag);if(className)node.className=className;if(content!==undefined)node.textContent=content;return node;};
  const id=(name)=>document.getElementById(name);
  const states={"verified":"Verified","in-progress":"In progress","planned":"Planned","blocked":"Blocked"};
  if(!data || !Array.isArray(data.phases)){id("roadmap").replaceChildren(el("p","load-error","Unable to load the milestone data. Refresh the page to retry."));return;}
  const tasks=data.phases.flatMap(phase=>phase.tasks);
  const counts={"verified":0,"in-progress":0,"planned":0,"blocked":0};
  for(const task of tasks){if(Object.hasOwn(counts,task.status))counts[task.status]++;else {task.status="planned";counts.planned++;}}
  const pct=(n,total=tasks.length)=>total?100*n/total:0;
  id("version").textContent=data.version;
  id("updated").textContent="Updated "+data.updated;
  id("summary").replaceChildren(...Object.entries(states).map(([key,label])=>{const card=el("div","score "+key);card.append(el("strong","",String(counts[key])),el("span","",label));return card;}));
  const progressLabel=el("div","progresslabel");progressLabel.append(el("strong","",counts.verified+" of "+tasks.length+" milestones verified"),el("span","",Math.round(pct(counts.verified))+"%"));
  const meter=el("div","meter");meter.setAttribute("role","progressbar");meter.setAttribute("aria-label","Verified milestones");meter.setAttribute("aria-valuenow",String(Math.round(pct(counts.verified))));meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax","100");
  for(const [className,state] of [["done","verified"],["doing","in-progress"],["blocked","blocked"]]){const pane=el("span",className);pane.style.width=pct(counts[state])+"%";meter.append(pane);}
  const explanation=el("p","note","Counts reflect individual milestones, not estimated engineering effort. Amber indicates active work; green indicates tested completion.");id("progressbox").replaceChildren(progressLabel,meter,explanation);
  const focus=tasks.find(t=>t.status==="in-progress"||t.status==="blocked")||tasks.find(t=>t.status==="planned");
  id("next-title").textContent=focus?focus.title:"All listed milestones verified";
  id("next-description").textContent=data.releaseNote|| (focus?focus.detail:"Review new requirements before the next release.");
  const filterOptions={all:"All milestones",...states};let selected="all";
  const filters=id("filters");
  function filterButtons(){filters.replaceChildren(...Object.entries(filterOptions).map(([key,label])=>{const button=el("button","filter",label+" ("+(key==="all"?tasks.length:counts[key])+")");button.type="button";button.dataset.filter=key;button.setAttribute("aria-pressed",String(selected===key));button.addEventListener("click",()=>{selected=key;render();for(const b of filters.children)b.setAttribute("aria-pressed",String(b.dataset.filter===selected));});return button;}));}
  function render(){const nodes=[];let count=0;
    for(const phase of data.phases){const visible=phase.tasks.filter(t=>selected==="all"||t.status===selected);if(!visible.length)continue;
      count+=visible.length;const section=el("section","phase");section.id="phase-"+phase.id;const header=el("div","phase-header");const main=el("div","phase-main");main.append(el("h2","",phase.title),el("p","phase-sub",phase.subtitle));
      const progress=el("div","phase-progress",phase.tasks.filter(t=>t.status==="verified").length+" / "+phase.tasks.length+" verified");const min=el("div","smallmeter");min.setAttribute("aria-hidden","true");const mini=el("span");mini.style.width=pct(phase.tasks.filter(t=>t.status==="verified").length,phase.tasks.length)+"%";min.append(mini);progress.append(min);header.append(main,progress);section.append(header);
      for(const task of visible){const card=el("article","task");card.dataset.status=task.status;card.id="task-"+task.id;const icon=el("span","task-icon",task.status==="verified"?"✓":task.status==="blocked"?"!":"");icon.setAttribute("aria-hidden","true");const title=el("div","task-title");title.append(el("h3","",task.title),el("p","",task.detail));const badge=el("span","badge "+task.status,states[task.status]);const details=el("details","details");const detailBox=el("div","detail-box");const accept=el("p");accept.append(el("b","","Acceptance check: "),document.createTextNode(task.acceptance));detailBox.append(accept);if(task.evidence){const evidence=el("p");evidence.append(el("b","","Evidence: "),document.createTextNode(task.evidence));detailBox.append(evidence);}details.append(el("summary","","Acceptance and evidence"),detailBox);card.append(icon,title,badge,details);section.append(card);}
      nodes.push(section);
    }
    id("result-count").textContent=count+" shown · "+tasks.length+" total";id("roadmap").replaceChildren(...(nodes.length?nodes:[el("p","empty","No milestones currently have this status.")]));
  }
  const sources=id("sources");for(const source of data.sources||[]){const item=el("li");const link=el("a","",source.title);link.href=source.url;link.rel="noopener noreferrer";link.target="_blank";item.append(link);sources.append(item);}
  filterButtons();render();
})();
