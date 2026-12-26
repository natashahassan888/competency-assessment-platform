"""Compare fewest steps with lowest study hours on the same graph."""
from heapq import heappop, heappush

# Directed edges represent alternative courses and the hours they take.
graph={'Start':[('Intensive',10),('Foundations',2)],
       'Foundations':[('Practice',3)],'Practice':[('Review',2)],
       'Intensive':[('Review',1)],'Review':[('Portfolio',1)],'Portfolio':[]}

def plan(method, basics):
    # BFS prioritises hop count. A* adds a lower bound to elapsed hours.
    start='Foundations' if basics else 'Start'
    queue=[(0,0,[start])]
    seen=set()
    while queue:
        _,hours,path=heappop(queue)
        node=path[-1]
        if node in seen:
            continue
        seen.add(node)
        if node=='Portfolio':
            return dict(path=path,hours=hours,expanded=len(seen))
        for nxt,cost in graph[node]:
            estimate={'Intensive':2,'Practice':3,'Foundations':6,'Review':1}.get(nxt,0)
            priority=hours+cost
            if method=='BFS':
                priority=len(path)
            if method=='A*':
                priority+=estimate
            heappush(queue,(priority,hours+cost,path+[nxt]))
